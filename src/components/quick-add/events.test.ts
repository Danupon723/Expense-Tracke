import { describe, expect, it } from "vitest";

import { isQuickAddShortcut } from "./events";

const key = (o: Partial<Parameters<typeof isQuickAddShortcut>[0]> = {}) => ({
  code: "KeyN",
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  repeat: false,
  defaultPrevented: false,
  ...o,
});

describe("isQuickAddShortcut", () => {
  it("กด N เฉยๆ บนหน้าปกติ = เปิด", () => {
    expect(isQuickAddShortcut(key(), { tagName: "BODY" }, false)).toBe(true);
    expect(isQuickAddShortcut(key(), null, false)).toBe(true);
  });
  it("ไม่จับเมื่อกำลังพิมพ์ในช่องกรอก/เลือก", () => {
    for (const tagName of ["INPUT", "textarea", "SELECT"]) {
      expect(isQuickAddShortcut(key(), { tagName }, false)).toBe(false);
    }
    expect(isQuickAddShortcut(key(), { tagName: "DIV", isContentEditable: true }, false)).toBe(false);
  });
  it("ไม่จับเมื่อมีปุ่มประกอบ (Ctrl+N เปิดหน้าต่างใหม่ ฯลฯ) หรือกดค้าง", () => {
    expect(isQuickAddShortcut(key({ ctrlKey: true }), null, false)).toBe(false);
    expect(isQuickAddShortcut(key({ metaKey: true }), null, false)).toBe(false);
    expect(isQuickAddShortcut(key({ altKey: true }), null, false)).toBe(false);
    expect(isQuickAddShortcut(key({ shiftKey: true }), null, false)).toBe(false);
    expect(isQuickAddShortcut(key({ repeat: true }), null, false)).toBe(false);
  });
  it("ไม่จับเมื่อ dialog เปิดอยู่ หรือมีตัวจัดการอื่นรับไปแล้ว หรือเป็นปุ่มอื่น", () => {
    expect(isQuickAddShortcut(key(), null, true)).toBe(false);
    expect(isQuickAddShortcut(key({ defaultPrevented: true }), null, false)).toBe(false);
    expect(isQuickAddShortcut(key({ code: "KeyM" }), null, false)).toBe(false);
  });
});
