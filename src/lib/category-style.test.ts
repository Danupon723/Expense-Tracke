import { describe, expect, it } from "vitest";

import {
  CATEGORY_COLORS,
  CATEGORY_COLOR_NAMES,
  CATEGORY_ICON_KEYS,
  CATEGORY_ICON_LABELS,
  categoryCssColor,
  colorKeyToSlot,
  resolveIconKey,
} from "./category-style";

describe("สี", () => {
  it("รหัสสี ↔ ช่องสี และมีชื่อไทยครบทุกสี", () => {
    expect(colorKeyToSlot("c0")).toBe(0);
    expect(colorKeyToSlot("c7")).toBe(7);
    expect(colorKeyToSlot("c8")).toBeNull();
    expect(colorKeyToSlot(null)).toBeNull();
    expect(colorKeyToSlot("#fff")).toBeNull();
    for (const c of CATEGORY_COLORS) expect(CATEGORY_COLOR_NAMES[c]).toBeTruthy();
  });
  it("categoryCssColor: รายรับ = เขียว เว้นแต่เลือกสีเอง; รายจ่ายไม่มีช่อง = เทา", () => {
    expect(categoryCssColor("income", null)).toBe("var(--color-income-500)");
    expect(categoryCssColor("income", 3)).toBe("var(--cat-3)");
    expect(categoryCssColor("expense", null)).toBe("var(--cat-neutral)");
    expect(categoryCssColor("expense", 2)).toBe("var(--cat-2)");
    expect(categoryCssColor("expense", 9)).toBe("var(--cat-neutral)");
  });
});

describe("ไอคอน", () => {
  it("ที่เลือกเองมาก่อนการเดาจากชื่อ", () => {
    expect(resolveIconKey("อาหาร", "gift")).toBe("gift");
  });
  it("ไม่ได้เลือก/ค่าไม่รู้จัก → เดาจากชื่อ", () => {
    expect(resolveIconKey("อาหาร", null)).toBe("food");
    expect(resolveIconKey("อาหาร", "nope")).toBe("food");
    expect(resolveIconKey("อะไรก็ไม่รู้", undefined)).toBe("default");
  });
  it("ทุกไอคอนที่เลือกได้มีป้ายภาษาไทย", () => {
    for (const k of CATEGORY_ICON_KEYS) expect(CATEGORY_ICON_LABELS[k]).toBeTruthy();
  });
});
