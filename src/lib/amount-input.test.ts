import { describe, expect, it } from "vitest";

import { addToAmount, formatAmountInput, rawAmount } from "./amount-input";

describe("rawAmount", () => {
  it.each([
    ["1,234.50", "1234.50"],
    ["abc12x3", "123"],
    ["1.2.3", "1.23"],
    ["12.345", "12.34"], // ทศนิยมไม่เกิน 2
    ["007", "7"],
    ["0.5", "0.5"],
    [".5", "0.5"],
    ["", ""],
    ["12345678901234", "1234567890"], // จำกัดหลักจำนวนเต็ม
  ])("%j → %j", (input, expected) => {
    expect(rawAmount(input)).toBe(expected);
  });
});

describe("formatAmountInput", () => {
  it.each([
    ["1234567", "1,234,567"],
    ["1234.5", "1,234.5"],
    ["12.", "12."], // ยังพิมพ์ทศนิยมค้างอยู่ ต้องไม่ถูกกลืนจุด
    ["999", "999"],
    ["1,000", "1,000"], // จัดรูปแบบซ้ำได้ผลเดิม
    ["", ""],
  ])("%j → %j", (input, expected) => {
    expect(formatAmountInput(input)).toBe(expected);
  });
});

describe("addToAmount", () => {
  it("บวกปุ่มลัดเข้ากับค่าปัจจุบัน", () => {
    expect(addToAmount("", 50)).toBe("50");
    expect(addToAmount("50", 100)).toBe("150");
    expect(addToAmount("1,000", 500)).toBe("1,500");
  });
  it("ไม่เพี้ยนจากทศนิยม float", () => {
    expect(addToAmount("0.1", 0.2)).toBe("0.3");
    expect(addToAmount("10.5", 50)).toBe("60.5");
  });
  it("ไม่ติดลบ", () => {
    expect(addToAmount("10", -50)).toBe("0");
  });
});
