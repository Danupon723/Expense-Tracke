import { describe, expect, it } from "vitest";

import { parseUntil, remainingSeconds } from "./cooldown";

describe("remainingSeconds", () => {
  it("ปัดขึ้น และไม่ติดลบ", () => {
    expect(remainingSeconds(60_000, 0)).toBe(60);
    expect(remainingSeconds(60_000, 59_001)).toBe(1);
    expect(remainingSeconds(60_000, 60_000)).toBe(0);
    expect(remainingSeconds(60_000, 90_000)).toBe(0);
  });
  it("ค่าเสีย → 0", () => {
    expect(remainingSeconds(null, 0)).toBe(0);
    expect(remainingSeconds(undefined, 0)).toBe(0);
    expect(remainingSeconds(Number.NaN, 0)).toBe(0);
  });
});

describe("parseUntil", () => {
  it("รับเฉพาะตัวเลขล้วนยาวพอเป็น timestamp", () => {
    expect(parseUntil("1767000000000")).toBe(1767000000000);
    expect(parseUntil("abc")).toBeNull();
    expect(parseUntil("12")).toBeNull();
    expect(parseUntil("-1767000000000")).toBeNull();
    expect(parseUntil(null)).toBeNull();
  });
});
