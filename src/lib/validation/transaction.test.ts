import { describe, expect, it } from "vitest";

import { fieldErrorsOf, transactionIdSchema, transactionInputSchema } from "./transaction";

const valid = {
  type: "expense",
  amount: "1234.50",
  categoryId: "3f1c2b9e-8a4d-4c1e-9b2a-7d6e5f4a3b2c",
  occurredOn: "2026-11-29",
  note: "  ข้าวมันไก่  ",
};

function errorsFor(input: Record<string, unknown>) {
  const r = transactionInputSchema.safeParse(input);
  expect(r.success).toBe(false);
  return r.success ? {} : fieldErrorsOf(r.error);
}

describe("transactionInputSchema", () => {
  it("แปลงข้อมูลที่ถูกต้องเป็นค่าที่พร้อมบันทึก", () => {
    expect(transactionInputSchema.parse(valid)).toEqual({
      type: "expense",
      amount: 1234.5,
      categoryId: valid.categoryId,
      occurredOn: "2026-11-29",
      note: "ข้าวมันไก่",
    });
  });

  it("รับจำนวนเงินที่มีคอมมา และค่าว่างของหมวด/บันทึกเป็น null", () => {
    const r = transactionInputSchema.parse({ ...valid, amount: "1,000", categoryId: "", note: "" });
    expect(r.amount).toBe(1000);
    expect(r.categoryId).toBeNull();
    expect(r.note).toBeNull();
  });

  it.each([
    ["", "กรุณากรอกจำนวนเงิน"],
    ["0", "จำนวนเงินต้องมากกว่า 0"],
    ["-5", "จำนวนเงินต้องเป็นตัวเลข และมีทศนิยมไม่เกิน 2 ตำแหน่ง"],
    ["12.345", "จำนวนเงินต้องเป็นตัวเลข และมีทศนิยมไม่เกิน 2 ตำแหน่ง"],
    ["abc", "จำนวนเงินต้องเป็นตัวเลข และมีทศนิยมไม่เกิน 2 ตำแหน่ง"],
    ["10000000000", "จำนวนเงินมากเกินไป"],
  ])("ปฏิเสธจำนวนเงิน %j", (amount, message) => {
    expect(errorsFor({ ...valid, amount }).amount).toBe(message);
  });

  it("ปฏิเสธประเภทที่ไม่ใช่ income/expense", () => {
    expect(errorsFor({ ...valid, type: "transfer" }).type).toBe("กรุณาเลือกประเภท");
  });

  it.each([
    ["", "กรุณาเลือกวันที่"],
    ["29/11/2026", "รูปแบบวันที่ไม่ถูกต้อง"],
    ["2026-02-30", "วันที่ไม่ถูกต้อง"],
  ])("ปฏิเสธวันที่ %j", (occurredOn, message) => {
    expect(errorsFor({ ...valid, occurredOn }).occurredOn).toBe(message);
  });

  it("ปฏิเสธหมวดหมู่ที่ไม่ใช่ uuid และบันทึกที่ยาวเกิน 500 ตัว", () => {
    const errors = errorsFor({ ...valid, categoryId: "food", note: "ก".repeat(501) });
    expect(errors.categoryId).toBe("หมวดหมู่ไม่ถูกต้อง");
    expect(errors.note).toMatch(/ไม่เกิน 500/);
  });

  it("FormData.get() คืน null เมื่อไม่มีช่องนั้น — ต้องได้ข้อความภาษาไทย", () => {
    const errors = errorsFor({ type: null, amount: null, categoryId: null, occurredOn: null, note: null });
    expect(errors).toMatchObject({
      type: "กรุณาเลือกประเภท",
      amount: "กรุณากรอกจำนวนเงิน",
      occurredOn: "กรุณาเลือกวันที่",
    });
  });
});

describe("transactionIdSchema", () => {
  it("รับ uuid และปฏิเสธค่าอื่น", () => {
    expect(transactionIdSchema.safeParse(valid.categoryId).success).toBe(true);
    expect(transactionIdSchema.safeParse("1; drop table").success).toBe(false);
  });
});

describe("วันที่ 29 ก.พ.", () => {
  it("รับ 29 ก.พ. ในปีอธิกสุรทิน (2028) แต่ปฏิเสธในปีปกติ (2027)", () => {
    expect(transactionInputSchema.safeParse({ ...valid, occurredOn: "2028-02-29" }).success).toBe(true);
    expect(errorsFor({ ...valid, occurredOn: "2027-02-29" }).occurredOn).toBe("วันที่ไม่ถูกต้อง");
  });
});
