import { describe, expect, it } from "vitest";

import type { CategoryLike, TxLike } from "./dashboard";
import { buildInsights, daysElapsedIn, expenseChangeText, savingsRateText } from "./insights";

const cats: CategoryLike[] = [
  { id: "food", name: "อาหาร", type: "expense" },
  { id: "trip", name: "เดินทาง", type: "expense" },
  { id: "pay", name: "เงินเดือน", type: "income" },
];
const tx = (type: "income" | "expense", amount: number, category_id: string | null, occurred_on: string): TxLike => ({
  type,
  amount,
  category_id,
  occurred_on,
});

describe("daysElapsedIn", () => {
  it("เดือนปัจจุบัน = วันที่ของวันนี้", () => expect(daysElapsedIn("2026-12", "2026-12-05")).toBe(5));
  it("เดือนที่ผ่านมา = ทั้งเดือน (รวม ก.พ. อธิกสุรทิน)", () => {
    expect(daysElapsedIn("2026-11", "2026-12-05")).toBe(30);
    expect(daysElapsedIn("2028-02", "2028-03-01")).toBe(29);
  });
  it("เดือนอนาคต = 0", () => expect(daysElapsedIn("2027-01", "2026-12-05")).toBe(0));
});

describe("buildInsights", () => {
  const current = [
    tx("income", 30000, "pay", "2026-12-01"),
    tx("expense", 3000, "food", "2026-12-02"),
    tx("expense", 1000, "trip", "2026-12-03"),
    tx("expense", 500, "food", "2026-12-04"),
  ];
  const previous = [tx("expense", 3000, "food", "2026-11-10")];

  it("คำนวณครบทุกตัว", () => {
    const r = buildInsights({ month: "2026-12", today: "2026-12-05", current, previous, categories: cats });
    expect(r.topCategory).toEqual({ id: "food", name: "อาหาร", amount: 3500, sharePercent: 78 });
    expect(r.dailyAverage).toEqual({ amount: 900, days: 5, isPartialMonth: true });
    expect(r.savingsRate).toEqual({ percent: 85 }); // (30000-4500)/30000
    expect(r.expenseChange).toEqual({ direction: "up", percent: 50 });
  });

  it("เดือนที่ผ่านมา: หารทั้งเดือน ไม่ใช่ partial", () => {
    const r = buildInsights({ month: "2026-11", today: "2026-12-05", current: previous, previous: [], categories: cats });
    expect(r.dailyAverage).toEqual({ amount: 100, days: 30, isPartialMonth: false });
    expect(r.expenseChange).toBeNull(); // ไม่มีเดือนก่อนให้เทียบ
  });

  it("ไม่มีรายจ่าย → ไม่มีหมวด/ค่าเฉลี่ย; ไม่มีรายรับ → ไม่มีอัตราออม", () => {
    const r = buildInsights({ month: "2026-12", today: "2026-12-05", current: [tx("income", 100, "pay", "2026-12-01")], previous: [], categories: cats });
    expect(r.topCategory).toBeNull();
    expect(r.dailyAverage).toBeNull();
    const r2 = buildInsights({ month: "2026-12", today: "2026-12-05", current: [tx("expense", 100, "food", "2026-12-01")], previous: [], categories: cats });
    expect(r2.savingsRate).toBeNull();
  });

  it("ค่าที่ไม่ระบุหมวดไม่ชนะหมวดจริง แม้ยอดสูงกว่า; ถ้ามีแต่ไม่ระบุหมวดก็แสดงได้", () => {
    const withUncat = [tx("expense", 5000, null, "2026-12-01"), tx("expense", 100, "food", "2026-12-01")];
    expect(buildInsights({ month: "2026-12", today: "2026-12-05", current: withUncat, previous: [], categories: cats }).topCategory?.name).toBe("อาหาร");
    const onlyUncat = [tx("expense", 5000, "deleted-cat", "2026-12-01")];
    expect(buildInsights({ month: "2026-12", today: "2026-12-05", current: onlyUncat, previous: [], categories: cats }).topCategory).toMatchObject({ id: null, name: "ไม่ระบุหมวดหมู่" });
  });

  it("เดือนอนาคต ไม่มีค่าเฉลี่ยต่อวัน", () => {
    const r = buildInsights({ month: "2027-01", today: "2026-12-05", current: [tx("expense", 10, "food", "2027-01-01")], previous: [], categories: cats });
    expect(r.dailyAverage).toBeNull();
  });

  it("ไม่เพี้ยนจาก float", () => {
    const r = buildInsights({ month: "2026-11", today: "2026-12-05", current: [tx("expense", 0.1, "food", "2026-11-01"), tx("expense", 0.2, "food", "2026-11-02")], previous: [], categories: cats });
    expect(r.topCategory?.amount).toBe(0.3);
  });
});

describe("ข้อความภาษาไทย", () => {
  it("savingsRateText", () => {
    expect(savingsRateText(-5)).toEqual({ tone: "bad", text: "ใช้จ่ายมากกว่ารายรับ" });
    expect(savingsRateText(0).tone).toBe("ok");
    expect(savingsRateText(5).text).toBe("ออมได้เล็กน้อย");
    expect(savingsRateText(10).text).toBe("ออมได้พอสมควร");
    expect(savingsRateText(20)).toEqual({ tone: "good", text: "ออมได้ดี" });
  });
  it("expenseChangeText", () => {
    expect(expenseChangeText({ direction: "up", percent: 12 })).toBe("ใช้มากกว่าเดือนก่อน 12%");
    expect(expenseChangeText({ direction: "down", percent: 3 })).toBe("ใช้น้อยกว่าเดือนก่อน 3%");
    expect(expenseChangeText({ direction: "same", percent: 0 })).toBe("ใช้เท่ากับเดือนก่อน");
    expect(expenseChangeText({ direction: "none", percent: 0 })).toBe("เดือนก่อนไม่มีรายจ่ายให้เทียบ");
  });
});
