import { describe, expect, it } from "vitest";

import { frequentCategoryIds, splitByFrequency } from "./frequent";

const tx = (type: "income" | "expense", category_id: string | null, occurred_on: string) => ({ type, category_id, occurred_on });

describe("frequentCategoryIds", () => {
  const list = [
    tx("expense", "food", "2026-12-01"),
    tx("expense", "food", "2026-12-02"),
    tx("expense", "food", "2026-12-03"),
    tx("expense", "travel", "2026-12-04"),
    tx("expense", "travel", "2026-12-05"),
    tx("expense", "shop", "2026-12-05"),
    tx("expense", null, "2026-12-05"), // ไม่ระบุหมวด: ไม่นับ
    tx("income", "salary", "2026-12-01"),
  ];

  it("เรียงตามจำนวนครั้ง และแยกตามประเภท", () => {
    expect(frequentCategoryIds(list, "expense")).toEqual(["food", "travel", "shop"]);
    expect(frequentCategoryIds(list, "income")).toEqual(["salary"]);
  });
  it("จำนวนเท่ากัน → ใช้ล่าสุดก่อน", () => {
    const l = [tx("expense", "a", "2026-12-01"), tx("expense", "b", "2026-12-09")];
    expect(frequentCategoryIds(l, "expense")).toEqual(["b", "a"]);
  });
  it("จำกัดจำนวน และรายการว่าง", () => {
    expect(frequentCategoryIds(list, "expense", 2)).toEqual(["food", "travel"]);
    expect(frequentCategoryIds([], "expense")).toEqual([]);
  });
});

describe("splitByFrequency", () => {
  const cats = [{ id: "a" }, { id: "b" }, { id: "c" }];
  it("หมวดที่ใช้บ่อยมาก่อน ที่เหลือคงลำดับเดิม", () => {
    expect(splitByFrequency(cats, ["c", "a"])).toEqual({ frequent: [{ id: "c" }, { id: "a" }], rest: [{ id: "b" }] });
  });
  it("ข้าม id ที่ไม่มีอยู่แล้ว (เช่น หมวดถูกลบ)", () => {
    expect(splitByFrequency(cats, ["zzz", "b"]).frequent).toEqual([{ id: "b" }]);
  });
});
