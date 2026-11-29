import { describe, expect, it } from "vitest";

import { formatTHB, formatThaiDate, todayInBangkok } from "./format";

describe("formatTHB", () => {
  it.each([
    [1234.5, "฿1,234.50"],
    [0, "฿0.00"],
    [1_000_000, "฿1,000,000.00"],
    [0.1 + 0.2, "฿0.30"],
    ["99.9", "฿99.90"],
  ])("%j → %s", (input, expected) => {
    expect(formatTHB(input)).toBe(expected);
  });

  it("ค่าที่ไม่ใช่ตัวเลขแสดงเป็น -", () => {
    expect(formatTHB("abc")).toBe("-");
    expect(formatTHB(Number.NaN)).toBe("-");
  });
});

describe("formatThaiDate", () => {
  it("แสดงวันที่แบบไทย ปี พ.ศ. และวันไม่เลื่อน", () => {
    expect(formatThaiDate("2026-11-29")).toBe("29 พ.ย. 2569");
    expect(formatThaiDate("2026-01-01")).toBe("1 ม.ค. 2569");
  });
});

describe("todayInBangkok", () => {
  it("ใช้เวลาไทย (UTC+7) — 20:00 UTC คือวันถัดไปในไทย", () => {
    expect(todayInBangkok(new Date("2026-11-29T20:00:00Z"))).toBe("2026-11-30");
    expect(todayInBangkok(new Date("2026-11-29T10:00:00Z"))).toBe("2026-11-29");
  });
});
