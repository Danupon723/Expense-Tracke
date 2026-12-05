import { describe, expect, it } from "vitest";

import { deleteWarnings, hasUsage, moveTargets, usageSummary } from "./category-delete";

const cats = [
  { id: "a", name: "อาหาร", type: "expense" },
  { id: "b", name: "เดินทาง", type: "expense" },
  { id: "c", name: "เงินเดือน", type: "income" },
  { id: "d", name: "กาแฟ", type: "expense" },
];

describe("moveTargets", () => {
  it("เฉพาะประเภทเดียวกัน ไม่รวมตัวเอง เรียงตามชื่อ", () => {
    expect(moveTargets(cats, cats[0]).map((c) => c.id)).toEqual(["d", "b"]);
    expect(moveTargets(cats, cats[2])).toEqual([]);
  });
});

describe("usage", () => {
  it("hasUsage นับเฉพาะรายการ/รายการประจำ (งบไม่ใช่รายการที่ย้ายได้)", () => {
    expect(hasUsage({ transactions: 0, recurring: 0, budgets: 2 })).toBe(false);
    expect(hasUsage({ transactions: 1, recurring: 0, budgets: 0 })).toBe(true);
    expect(hasUsage({ transactions: 0, recurring: 1, budgets: 0 })).toBe(true);
  });
  it("usageSummary", () => {
    expect(usageSummary({ transactions: 1200, recurring: 2, budgets: 0 })).toBe("1,200 รายการ, 2 รายการประจำ");
    expect(usageSummary({ transactions: 0, recurring: 0, budgets: 1 })).toBeNull();
  });
});

describe("deleteWarnings", () => {
  it("ลบโดยไม่ย้าย → เตือนว่ารายการจะไม่มีหมวด", () => {
    const w = deleteWarnings({ transactions: 3, recurring: 0, budgets: 0 }, false);
    expect(w).toHaveLength(1);
    expect(w[0]).toContain("ไม่มีหมวดหมู่");
  });
  it("ย้ายแล้วไม่ต้องเตือนเรื่องรายการ แต่ยังเตือนเรื่องงบ", () => {
    expect(deleteWarnings({ transactions: 3, recurring: 1, budgets: 0 }, true)).toEqual([]);
    expect(deleteWarnings({ transactions: 3, recurring: 0, budgets: 1 }, true)[0]).toContain("งบประมาณ");
  });
  it("หมวดว่างและไม่มีงบ → ไม่มีคำเตือน", () => {
    expect(deleteWarnings({ transactions: 0, recurring: 0, budgets: 0 }, false)).toEqual([]);
  });
});
