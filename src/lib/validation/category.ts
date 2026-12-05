import { z } from "zod";

import { CATEGORY_COLORS, CATEGORY_ICON_KEYS } from "../category-style";

import { emptyToUndefined, typeSchema } from "./transaction";

export const MAX_CATEGORY_NAME_LENGTH = 50; // ตรงกับ check ใน 001_init.sql

/** ชื่อหมวด: ตัดช่องว่างหัวท้าย, ยุบช่องว่างซ้อน, 1–50 ตัวอักษร */
export const categoryNameSchema = z
  .string({ error: "กรุณากรอกชื่อหมวดหมู่" })
  .transform((s) => s.trim().replace(/\s+/g, " "))
  .pipe(
    z
      .string()
      .min(1, { error: "กรุณากรอกชื่อหมวดหมู่" })
      .max(MAX_CATEGORY_NAME_LENGTH, { error: `ชื่อหมวดหมู่ยาวได้ไม่เกิน ${MAX_CATEGORY_NAME_LENGTH} ตัวอักษร` }),
  );

/** สี/ไอคอน: ว่าง = อัตโนมัติ (null) · ต้องเป็นรหัสจากชุดที่เตรียมไว้เท่านั้น */
export const categoryColorSchema = z.preprocess(
  emptyToUndefined,
  z.enum(CATEGORY_COLORS, { error: "สีที่เลือกไม่ถูกต้อง" }).nullish().transform((v) => v ?? null),
);
export const categoryIconSchema = z.preprocess(
  emptyToUndefined,
  z.enum(CATEGORY_ICON_KEYS, { error: "ไอคอนที่เลือกไม่ถูกต้อง" }).nullish().transform((v) => v ?? null),
);

export const categoryIdSchema = z.uuid({ error: "ไม่พบหมวดหมู่นี้" });

export const categoryCreateSchema = z.object({
  name: categoryNameSchema,
  type: typeSchema,
  color: categoryColorSchema,
  icon: categoryIconSchema,
});

export const categoryUpdateSchema = z.object({
  id: categoryIdSchema,
  name: categoryNameSchema,
  color: categoryColorSchema,
  icon: categoryIconSchema,
});

/** ลบหมวด: moveTo = id หมวดปลายทางที่จะย้ายรายการไป (ว่าง = ไม่ย้าย รายการจะไม่มีหมวด) */
export const categoryDeleteSchema = z.object({
  id: categoryIdSchema,
  moveTo: z.preprocess(emptyToUndefined, categoryIdSchema.nullish().transform((v) => v ?? null)),
});

export type CategoryField = "name" | "type" | "color" | "icon" | "moveTo";

export function fieldErrorsOf(error: z.ZodError): Partial<Record<CategoryField, string>> {
  const out: Partial<Record<CategoryField, string>> = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as CategoryField | undefined;
    if (key && !(key in out)) out[key] = issue.message;
  }
  return out;
}

export function formDataToCategoryInput(formData: FormData) {
  return Object.fromEntries(["id", "name", "type", "color", "icon", "moveTo"].map((k) => [k, formData.get(k)]));
}
