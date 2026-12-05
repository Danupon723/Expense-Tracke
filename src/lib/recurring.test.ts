import { describe, expect, it } from "vitest";

import {
  daysBetween,
  daysInMonth,
  describeSchedule,
  nextOccurrence,
  occurrenceInMonth,
  relativeDays,
  type RecurringRule,
} from "./recurring";
import { recurringInputSchema } from "./validation/recurring";

describe("daysInMonth / occurrenceInMonth", () => {
  it("ก.พ. ปีอธิกสุรทิน (2028) มี 29 วัน ปีปกติ (2027) มี 28 วัน", () => {
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2027, 2)).toBe(28);
    expect(daysInMonth(2100, 2)).toBe(28); // หาร 100 ลงตัวแต่ไม่ลงตัว 400 → ไม่ใช่ปีอธิกสุรทิน
    expect(daysInMonth(2000, 2)).toBe(29);
  });

  it.each([
    // year, month, day, expected
    [2028, 2, 31, "2028-02-29"], // ก.พ. อธิกสุรทิน
    [2027, 2, 31, "2027-02-28"], // ก.พ. ปกติ
    [2027, 2, 29, "2027-02-28"],
    [2028, 2, 29, "2028-02-29"],
    [2026, 4, 31, "2026-04-30"], // เดือน 30 วัน
    [2026, 11, 31, "2026-11-30"],
    [2026, 12, 31, "2026-12-31"], // เดือน 31 วัน ใช้ได้ตรงๆ
    [2026, 1, 1, "2026-01-01"],
    [2026, 6, 15, "2026-06-15"],
  ])("%d-%d วันที่ %d → %s", (y, m, d, expected) => {
    expect(occurrenceInMonth(y, m, d)).toBe(expected);
  });
});

const rule = (over: Partial<RecurringRule> = {}): RecurringRule => ({
  day_of_month: 31,
  start_date: "2026-01-01",
  end_date: null,
  is_active: true,
  last_generated_on: null,
  ...over,
});

describe("nextOccurrence", () => {
  it("day 31: งวดถัดไปของ พ.ย. คือ 30 พ.ย.", () => {
    expect(nextOccurrence(rule(), "2026-11-29")).toBe("2026-11-30");
  });

  it("ข้ามปี: หลัง 31 ธ.ค. ถูกสร้างแล้ว งวดถัดไปคือ 31 ม.ค. ปีถัดไป", () => {
    expect(nextOccurrence(rule({ last_generated_on: "2026-12-31" }), "2026-12-31")).toBe("2027-01-31");
  });

  it("ข้ามปี: day 15 วันที่ 20 ธ.ค. → 15 ม.ค. ปีถัดไป", () => {
    expect(nextOccurrence(rule({ day_of_month: 15 }), "2026-12-20")).toBe("2027-01-15");
  });

  it("ก.พ. ปีอธิกสุรทิน: day 30 หลังสิ้นเดือน ม.ค. → 29 ก.พ. 2028", () => {
    expect(nextOccurrence(rule({ day_of_month: 30, last_generated_on: "2028-01-30" }), "2028-02-01")).toBe("2028-02-29");
  });

  it("ก.พ. ปีปกติ: day 29 → 28 ก.พ. 2027 แล้วต่อด้วย 29 มี.ค.", () => {
    expect(nextOccurrence(rule({ day_of_month: 29 }), "2027-02-10")).toBe("2027-02-28");
    expect(nextOccurrence(rule({ day_of_month: 29, last_generated_on: "2027-02-28" }), "2027-02-28")).toBe("2027-03-29");
  });

  it("งวดวันนี้ยังไม่ถูกสร้าง → วันนี้", () => {
    expect(nextOccurrence(rule({ day_of_month: 29 }), "2026-11-29")).toBe("2026-11-29");
  });

  it("ยังไม่ถึงวันเริ่ม → นับจากวันเริ่ม", () => {
    expect(nextOccurrence(rule({ day_of_month: 5, start_date: "2027-03-10" }), "2026-11-29")).toBe("2027-04-05");
  });

  it("เลยวันสิ้นสุด หรือปิดใช้งาน → null", () => {
    expect(nextOccurrence(rule({ day_of_month: 5, end_date: "2026-12-01" }), "2026-11-29")).toBeNull();
    expect(nextOccurrence(rule({ is_active: false }), "2026-11-29")).toBeNull();
  });

  it("งวดตรงวันสิ้นสุดพอดียังนับ", () => {
    expect(nextOccurrence(rule({ day_of_month: 5, end_date: "2026-12-05" }), "2026-11-29")).toBe("2026-12-05");
  });
});

describe("describeSchedule", () => {
  it("วัน 29–31 มีคำอธิบายเรื่องเดือนที่สั้นกว่า", () => {
    expect(describeSchedule(15)).toBe("ทุกวันที่ 15 ของเดือน");
    expect(describeSchedule(31)).toContain("วันสุดท้ายของเดือน");
  });
});

describe("recurringInputSchema", () => {
  const valid = {
    type: "expense",
    amount: "12,000",
    categoryId: "",
    note: "ค่าเช่าห้อง",
    dayOfMonth: "31",
    startDate: "2026-11-01",
    endDate: "",
  };

  it("แปลงค่าจากฟอร์ม: วันที่ของเดือนเป็นตัวเลข หมวด/วันสิ้นสุดว่างเป็น null", () => {
    expect(recurringInputSchema.parse(valid)).toEqual({
      type: "expense",
      amount: 12000,
      categoryId: null,
      note: "ค่าเช่าห้อง",
      dayOfMonth: 31,
      startDate: "2026-11-01",
      endDate: null,
    });
  });

  it.each([
    ["0", "วันที่ของเดือนต้องอยู่ระหว่าง 1–31"],
    ["32", "วันที่ของเดือนต้องอยู่ระหว่าง 1–31"],
    ["1.5", "วันที่ของเดือนต้องอยู่ระหว่าง 1–31"],
    ["", "กรุณาเลือกวันที่ของเดือน"],
  ])("ปฏิเสธวันที่ของเดือน %j", (dayOfMonth, message) => {
    const r = recurringInputSchema.safeParse({ ...valid, dayOfMonth });
    expect(r.success).toBe(false);
    expect(r.error?.issues.find((i) => i.path[0] === "dayOfMonth")?.message).toBe(message);
  });

  it("วันสิ้นสุดต้องไม่ก่อนวันเริ่ม", () => {
    const r = recurringInputSchema.safeParse({ ...valid, endDate: "2026-10-31" });
    expect(r.success).toBe(false);
    expect(r.error?.issues.find((i) => i.path[0] === "endDate")?.message).toBe("วันสิ้นสุดต้องไม่ก่อนวันเริ่ม");
    expect(recurringInputSchema.safeParse({ ...valid, endDate: "2026-11-01" }).success).toBe(true);
  });

  it("ปฏิเสธวันเริ่มที่ไม่มีจริง (29 ก.พ. ปีปกติ)", () => {
    expect(recurringInputSchema.safeParse({ ...valid, startDate: "2027-02-29" }).success).toBe(false);
  });
});

describe("relativeDays / daysBetween", () => {
  it("วันนี้ พรุ่งนี้ อีก N วัน", () => {
    expect(relativeDays("2026-12-05", "2026-12-05")).toBe("วันนี้");
    expect(relativeDays("2026-12-06", "2026-12-05")).toBe("พรุ่งนี้");
    expect(relativeDays("2026-12-15", "2026-12-05")).toBe("อีก 10 วัน");
  });
  it("ข้ามเดือน/ปี และเดือนกุมภาพันธ์", () => {
    expect(daysBetween("2026-12-25", "2027-01-05")).toBe(11);
    expect(daysBetween("2028-02-28", "2028-03-01")).toBe(2); // ปีอธิกสุรทิน
  });
});
