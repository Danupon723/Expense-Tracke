import { describe, expect, it } from "vitest";

import { normalizeOrigin, resolveOrigin } from "./origin";

describe("normalizeOrigin", () => {
  it("ตัด path และท้าย / เหลือ origin", () => {
    expect(normalizeOrigin("https://app.example.com/")).toBe("https://app.example.com");
    expect(normalizeOrigin(" https://app.example.com/some/path?x=1 ")).toBe("https://app.example.com");
    expect(normalizeOrigin("http://localhost:3000")).toBe("http://localhost:3000");
  });
  it("ไม่ใช่ http(s) หรือเสีย → null", () => {
    for (const v of ["javascript:alert(1)", "ftp://x.com", "not a url", "", null, undefined]) {
      expect(normalizeOrigin(v)).toBeNull();
    }
  });
});

describe("resolveOrigin", () => {
  it("NEXT_PUBLIC_SITE_URL มาก่อน header (กัน Host ปลอม)", () => {
    expect(resolveOrigin({ siteUrl: "https://real.example.com", origin: "https://evil.com", host: "evil.com" })).toBe("https://real.example.com");
  });
  it("ไม่มี env → ใช้ Origin แล้วค่อย Host", () => {
    expect(resolveOrigin({ origin: "https://a.example.com" })).toBe("https://a.example.com");
    expect(resolveOrigin({ host: "b.example.com", forwardedProto: "https" })).toBe("https://b.example.com");
    expect(resolveOrigin({ host: "localhost:3000", forwardedProto: "http" })).toBe("http://localhost:3000");
  });
  it("x-forwarded-host มาก่อน host และ proto แปลกๆ ถือเป็น https", () => {
    expect(resolveOrigin({ host: "internal", forwardedHost: "pub.example.com", forwardedProto: "weird" })).toBe("https://pub.example.com");
  });
  it("env เสีย → ตกไปใช้ header; ไม่มีอะไรเลย → localhost", () => {
    expect(resolveOrigin({ siteUrl: "nope", host: "c.example.com" })).toBe("https://c.example.com");
    expect(resolveOrigin({})).toBe("http://localhost:3000");
  });
});
