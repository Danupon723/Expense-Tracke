import { runInNewContext } from "node:vm";

import { describe, expect, it } from "vitest";

import { parsePreference, resolveTheme, THEME_INIT_SCRIPT, THEME_STORAGE_KEY } from "./theme";

describe("parsePreference", () => {
  it.each([
    ["light", "light"],
    ["dark", "dark"],
    ["system", "system"],
    [null, "system"], // ยังไม่เคยเลือก → ตามระบบ (ค่าเริ่มต้น)
    ["", "system"],
    ["blue", "system"],
    [undefined, "system"],
  ])("%j → %s", (value, expected) => {
    expect(parsePreference(value)).toBe(expected);
  });
});

describe("resolveTheme", () => {
  it("ตามระบบ → ใช้ค่าจาก prefers-color-scheme", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });

  it("เลือกเองแล้วไม่สนระบบ", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});

/** รันสคริปต์ใน <head> กับ document/localStorage จำลอง แล้วดูผลบน <html> */
function runInitScript(opts: { stored?: string | null; systemDark: boolean; storageThrows?: boolean; initialClass?: string }) {
  const classes = new Set((opts.initialClass ?? "").split(" ").filter(Boolean));
  const root = {
    classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c) },
    style: { colorScheme: "" },
  };
  const context = {
    localStorage: {
      getItem: (key: string) => {
        if (opts.storageThrows) throw new Error("SecurityError");
        return key === THEME_STORAGE_KEY ? (opts.stored ?? null) : null;
      },
    },
    window: { matchMedia: (q: string) => ({ matches: q.includes("dark") && opts.systemDark }) },
    document: { documentElement: root },
  };
  runInNewContext(THEME_INIT_SCRIPT, context);
  return { classes: [...classes].sort(), colorScheme: root.style.colorScheme };
}

describe("THEME_INIT_SCRIPT (กันหน้าจอกะพริบ)", () => {
  it.each([
    // stored, systemDark, expected class
    [null, true, "dark"], // ค่าเริ่มต้น = ตามระบบ
    [null, false, "light"],
    ["system", true, "dark"],
    ["dark", false, "dark"], // เลือกมืดเอง แม้ระบบสว่าง
    ["light", true, "light"], // เลือกสว่างเอง แม้ระบบมืด
    ["garbage", true, "dark"], // ค่าเสีย → ตามระบบ
  ] as const)("เก็บไว้ %j, ระบบมืด=%s → %s", (stored, systemDark, expected) => {
    const r = runInitScript({ stored, systemDark });
    expect(r.classes).toEqual([expected]);
    expect(r.colorScheme).toBe(expected);
  });

  it("สลับ class เดิมออก (ไม่มีทั้ง light และ dark พร้อมกัน)", () => {
    expect(runInitScript({ stored: "dark", systemDark: false, initialClass: "light h-full" }).classes).toEqual(["dark", "h-full"]);
  });

  it("localStorage ถูกปิด (เช่นโหมดส่วนตัวบางแบบ) → ไม่ throw และใช้ตามระบบ", () => {
    expect(runInitScript({ systemDark: true, storageThrows: true }).classes).toEqual(["dark"]);
  });
});
