import { describe, expect, it } from "vitest";

import { parseLastUsed, resolveLastUsed, serializeLastUsed } from "./last-used";

const cats = [
  { id: "food", type: "expense" as const },
  { id: "pay", type: "income" as const },
];

describe("parseLastUsed", () => {
  it("ไปกลับได้", () => {
    const v = { type: "income" as const, categoryId: "pay" };
    expect(parseLastUsed(serializeLastUsed(v))).toEqual(v);
  });
  it("ค่าเสีย/ว่าง/ผิดชนิด → null", () => {
    expect(parseLastUsed(null)).toBeNull();
    expect(parseLastUsed("{not json")).toBeNull();
    expect(parseLastUsed("null")).toBeNull();
    expect(parseLastUsed('{"type":"transfer"}')).toBeNull();
  });
  it("categoryId ที่ไม่ใช่ string → null", () => {
    expect(parseLastUsed('{"type":"expense","categoryId":5}')).toEqual({ type: "expense", categoryId: null });
  });
});

describe("resolveLastUsed", () => {
  it("ไม่เคยใช้ = รายจ่าย ไม่ระบุหมวด", () => {
    expect(resolveLastUsed(null, cats)).toEqual({ type: "expense", categoryId: null });
  });
  it("คงค่าเดิมถ้าหมวดยังอยู่และตรงประเภท", () => {
    expect(resolveLastUsed({ type: "expense", categoryId: "food" }, cats)).toEqual({ type: "expense", categoryId: "food" });
  });
  it("ทิ้งหมวดที่ถูกลบหรือผิดประเภท แต่คงประเภท", () => {
    expect(resolveLastUsed({ type: "expense", categoryId: "gone" }, cats)).toEqual({ type: "expense", categoryId: null });
    expect(resolveLastUsed({ type: "income", categoryId: "food" }, cats)).toEqual({ type: "income", categoryId: null });
  });
});
