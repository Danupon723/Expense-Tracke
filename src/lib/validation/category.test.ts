import { describe, expect, it } from "vitest";

import { categoryCreateSchema, categoryDeleteSchema, categoryUpdateSchema, fieldErrorsOf } from "./category";

const ID = "00000000-0000-4000-8000-000000000001";

describe("categoryCreateSchema", () => {
  it("รับข้อมูลที่ถูกต้อง ตัดช่องว่างและยุบช่องว่างซ้อน", () => {
    const r = categoryCreateSchema.parse({ name: "  กาแฟ   ร้านโปรด ", type: "expense", color: "c3", icon: "food" });
    expect(r).toEqual({ name: "กาแฟ ร้านโปรด", type: "expense", color: "c3", icon: "food" });
  });
  it("สี/ไอคอนว่าง = null (อัตโนมัติ)", () => {
    const r = categoryCreateSchema.parse({ name: "ก", type: "income", color: "", icon: null });
    expect(r).toMatchObject({ color: null, icon: null });
  });
  it("ชื่อว่าง/มีแต่ช่องว่าง/ยาวเกิน 50 ไม่ผ่าน", () => {
    for (const name of ["", "   ", "ก".repeat(51)]) {
      expect(categoryCreateSchema.safeParse({ name, type: "expense" }).success).toBe(false);
    }
    expect(categoryCreateSchema.safeParse({ name: "ก".repeat(50), type: "expense" }).success).toBe(true);
    expect(categoryCreateSchema.safeParse({ type: "expense" }).success).toBe(false);
  });
  it("ประเภท/สี/ไอคอนนอกชุดที่เตรียมไว้ไม่ผ่าน (กันค่าแปลกปลอม)", () => {
    const base = { name: "ก", type: "expense" };
    expect(categoryCreateSchema.safeParse({ ...base, type: "transfer" }).success).toBe(false);
    expect(categoryCreateSchema.safeParse({ ...base, color: "c8" }).success).toBe(false);
    expect(categoryCreateSchema.safeParse({ ...base, color: "#ff0000" }).success).toBe(false);
    expect(categoryCreateSchema.safeParse({ ...base, icon: "default" }).success).toBe(false);
    expect(categoryCreateSchema.safeParse({ ...base, icon: "<script>" }).success).toBe(false);
  });
  it("fieldErrorsOf ให้ข้อความรายช่อง", () => {
    const r = categoryCreateSchema.safeParse({ name: "", type: "expense", color: "zz" });
    expect(r.success).toBe(false);
    if (!r.success) {
      const e = fieldErrorsOf(r.error);
      expect(e.name).toBe("กรุณากรอกชื่อหมวดหมู่");
      expect(e.color).toBe("สีที่เลือกไม่ถูกต้อง");
    }
  });
});

describe("categoryUpdateSchema", () => {
  it("ต้องมี id เป็น uuid", () => {
    expect(categoryUpdateSchema.safeParse({ id: "x", name: "ก" }).success).toBe(false);
    expect(categoryUpdateSchema.safeParse({ id: ID, name: "ก" }).success).toBe(true);
  });
});

describe("categoryDeleteSchema", () => {
  it("moveTo ว่าง = ไม่ย้าย (null), ต้องเป็น uuid ถ้าระบุ", () => {
    expect(categoryDeleteSchema.parse({ id: ID, moveTo: "" }).moveTo).toBeNull();
    expect(categoryDeleteSchema.parse({ id: ID }).moveTo).toBeNull();
    expect(categoryDeleteSchema.parse({ id: ID, moveTo: ID }).moveTo).toBe(ID);
    expect(categoryDeleteSchema.safeParse({ id: ID, moveTo: "abc" }).success).toBe(false);
  });
});
