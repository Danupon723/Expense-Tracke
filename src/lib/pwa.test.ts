import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";

import { describe, expect, it } from "vitest";

import manifest from "../app/manifest";

const root = join(__dirname, "..", "..");

/** อ่านขนาดภาพจาก header ของไฟล์ PNG (IHDR) */
function pngSize(path: string) {
  const buf = readFileSync(path);
  expect(buf.subarray(1, 4).toString("ascii")).toBe("PNG");
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

describe("Web App Manifest", () => {
  const m = manifest();

  it("มีฟิลด์ที่จำเป็นสำหรับการติดตั้งครบ", () => {
    expect(m).toMatchObject({
      name: "Expense Tracker",
      short_name: "รายรับรายจ่าย",
      lang: "th",
      start_url: "/dashboard",
      display: "standalone",
    });
    expect(m.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(m.background_color).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it("มีไอคอน 192, 512 และ maskable 512 — ไฟล์มีจริงและขนาดตรง", () => {
    const icons = m.icons ?? [];
    const find = (sizes: string, purpose: string) => icons.find((i) => i.sizes === sizes && i.purpose === purpose);
    for (const [sizes, purpose] of [["192x192", "any"], ["512x512", "any"], ["512x512", "maskable"]] as const) {
      const icon = find(sizes, purpose);
      expect(icon, `${sizes} ${purpose}`).toBeDefined();
      expect(icon!.type).toBe("image/png");
      const [w, h] = sizes.split("x").map(Number);
      expect(pngSize(join(root, "public", icon!.src))).toEqual({ width: w, height: h });
    }
  });

  it("apple-touch-icon 180×180 อยู่ใน src/app (Next ใส่ <link> ให้อัตโนมัติ)", () => {
    expect(pngSize(join(root, "src", "app", "apple-icon.png"))).toEqual({ width: 180, height: 180 });
  });
});

// ---------------------------------------------------------------- service worker

type Strategy = "passthrough" | "network-first-offline" | "cache-first";

/** โหลด public/sw.js ใน sandbox แล้วดึงฟังก์ชัน strategyFor ออกมาทดสอบ */
function loadStrategyFor(origin: string): (req: object) => Strategy {
  const code = readFileSync(join(root, "public", "sw.js"), "utf8");
  const context: Record<string, unknown> = {
    self: { location: { origin }, addEventListener: () => undefined },
    URL,
  };
  runInNewContext(code, context);
  return context.strategyFor as (req: object) => Strategy;
}

const ORIGIN = "https://expense.example.com";
const strategyFor = loadStrategyFor(ORIGIN);
const req = (path: string, init: { method?: string; mode?: string; headers?: Record<string, string> } = {}) => ({
  url: path.startsWith("http") ? path : ORIGIN + path,
  method: init.method ?? "GET",
  mode: init.mode ?? "cors",
  headers: new Headers(init.headers),
});

describe("service worker: เลือกวิธีแคช", () => {
  it.each([
    ["/_next/static/chunks/app-abc123.js", "cache-first"],
    ["/_next/static/css/def456.css", "cache-first"],
    ["/icons/icon-192.png", "cache-first"],
    ["/apple-icon.png", "cache-first"],
    ["/icon.svg", "cache-first"],
  ])("static %s → %s", (path, expected) => {
    expect(strategyFor(req(path))).toBe(expected);
  });

  it("เปิดหน้า (navigation) → network-first + หน้า /offline เมื่อออฟไลน์ (ไม่แคช HTML)", () => {
    expect(strategyFor(req("/dashboard", { mode: "navigate" }))).toBe("network-first-offline");
    expect(strategyFor(req("/transactions?month=2026-11", { mode: "navigate" }))).toBe("network-first-offline");
  });

  it.each([
    ["Server Action (POST)", req("/transactions", { method: "POST", headers: { "Next-Action": "abc" } })],
    ["DELETE", req("/anything", { method: "DELETE" })],
    ["Route Handler CSV", req("/api/transactions/export?month=2026-11")],
    ["Route Handler CSV (เปิดเป็นหน้า)", req("/api/transactions/export?month=all", { mode: "navigate" })],
    ["ข้อมูล RSC (header)", req("/dashboard", { headers: { RSC: "1" } })],
    ["ข้อมูล RSC (?_rsc)", req("/dashboard?_rsc=xyz")],
    ["Supabase REST", req("https://abcdefghijklmnopqrst.supabase.co/rest/v1/transactions")],
    ["Supabase Auth", req("https://abcdefghijklmnopqrst.supabase.co/auth/v1/token")],
    ["Supabase โดเมนอื่น", req("https://project.supabase.in/rest/v1/x")],
    ["static ของโดเมนอื่น", req("https://cdn.example.org/_next/static/x.js")],
    ["manifest", req("/manifest.webmanifest")],
    ["ไฟล์อื่นที่ไม่อยู่ในรายการ", req("/robots.txt")],
  ])("%s → ปล่อยผ่าน (ไม่แคช)", (_label, request) => {
    expect(strategyFor(request)).toBe("passthrough");
  });

  it("มีเวอร์ชันแคช และล้างเฉพาะแคชของเราตอน activate", () => {
    const code = readFileSync(join(root, "public", "sw.js"), "utf8");
    expect(code).toMatch(/const CACHE_VERSION = "v\d+"/);
    expect(code).toMatch(/k\.startsWith\(CACHE_PREFIX\) && k !== STATIC_CACHE/);
    expect(code).toContain("skipWaiting");
    expect(code).toContain("clients.claim");
  });
});

// ---------------------------------------------------------------- proxy

describe("proxy matcher: ไฟล์ PWA เข้าได้โดยไม่ต้อง login", () => {
  // Next ต้องการ matcher เป็น string literal — อ่านจากไฟล์ตรงๆ
  const source = readFileSync(join(root, "src", "proxy.ts"), "utf8");
  const literal = /matcher:\s*\[\s*(?:\/\/[^\n]*\n\s*)*("(?:[^"\\]|\\.)*")/.exec(source)![1];
  const matcher = new RegExp(`^${JSON.parse(literal)}$`);

  it.each(["/sw.js", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/maskable-512.png", "/apple-icon.png", "/icon.svg", "/offline", "/_next/static/chunks/a.js"])(
    "%s ไม่ผ่าน proxy",
    (path) => {
      expect(matcher.test(path)).toBe(false);
    },
  );

  it.each(["/dashboard", "/transactions", "/offline-tools", "/api/transactions/export", "/login"])(
    "%s ยังผ่าน proxy (ตรวจ login / refresh session)",
    (path) => {
      expect(matcher.test(path)).toBe(true);
    },
  );
});
