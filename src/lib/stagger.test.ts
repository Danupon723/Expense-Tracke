import { describe, expect, it } from "vitest";

import { STAGGER_MAX, staggerIndex, staggerStyle } from "./stagger";

describe("stagger", () => {
  it("ลำดับต้นๆ ตรงตัว และไม่เกิน 10 ใบแรก", () => {
    expect(staggerIndex(0)).toBe(0);
    expect(staggerIndex(4)).toBe(4);
    expect(staggerIndex(9)).toBe(STAGGER_MAX - 1);
    expect(staggerIndex(50)).toBe(STAGGER_MAX - 1);
  });
  it("ค่าแปลกๆ ไม่ติดลบ/ไม่เป็นทศนิยม", () => {
    expect(staggerIndex(-3)).toBe(0);
    expect(staggerIndex(2.7)).toBe(2);
  });
  it("คืน CSS variable --i", () => {
    expect(staggerStyle(3)).toEqual({ "--i": 3 });
  });
});
