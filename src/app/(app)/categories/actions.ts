"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import type { CategoryUsage } from "@/lib/category-delete";
import { createClient } from "@/lib/supabase/server";
import {
  categoryCreateSchema,
  categoryDeleteSchema,
  categoryIdSchema,
  categoryUpdateSchema,
  fieldErrorsOf,
  formDataToCategoryInput,
  type CategoryField,
} from "@/lib/validation/category";

export type CategoryResult =
  | { ok: true }
  | { ok: false; error?: string; fieldErrors?: Partial<Record<CategoryField, string>> };

export type UsageResult = { ok: true; usage: CategoryUsage } | { ok: false; error: string };

/** จำกัดจำนวนหมวดต่อผู้ใช้ (กันสร้างรัวๆ จนหน้าและกราฟใช้ยาก) */
const MAX_CATEGORIES = 100;

function dbError(error: PostgrestError, action: string): CategoryResult {
  console.error(`[categories:${action}]`, error.code, error.message);
  if (error.code === "23505") {
    return { ok: false, fieldErrors: { name: "มีหมวดหมู่ชื่อนี้อยู่แล้ว (ประเภทเดียวกัน) กรุณาใช้ชื่ออื่น" } };
  }
  if (error.code === "42501") {
    return { ok: false, error: "ไม่มีสิทธิ์เข้าถึงข้อมูล กรุณาเข้าสู่ระบบใหม่ หรือแจ้งผู้ดูแลระบบ" };
  }
  return { ok: false, error: "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" };
}

// หมวดหมู่ใช้ทั้งแอป (รายการ กราฟ งบ รายการประจำ) → ล้างแคชทุกหน้า
const refresh = () => revalidatePath("/", "layout");

export async function createCategory(formData: FormData): Promise<CategoryResult> {
  const user = await requireUser();
  const parsed = categoryCreateSchema.safeParse(formDataToCategoryInput(formData));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrorsOf(parsed.error) };

  const supabase = await createClient();
  const { count, error: countError } = await supabase.from("categories").select("id", { count: "exact", head: true });
  if (countError) return dbError(countError, "count");
  if ((count ?? 0) >= MAX_CATEGORIES) {
    return { ok: false, error: `สร้างหมวดหมู่ได้ไม่เกิน ${MAX_CATEGORIES} หมวด กรุณาลบหมวดที่ไม่ใช้ก่อน` };
  }

  const { error } = await supabase.from("categories").insert({ ...parsed.data, user_id: user.id });
  if (error) return dbError(error, "create");
  refresh();
  return { ok: true };
}

export async function updateCategory(formData: FormData): Promise<CategoryResult> {
  await requireUser();
  const parsed = categoryUpdateSchema.safeParse(formDataToCategoryInput(formData));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrorsOf(parsed.error) };

  const { id, ...changes } = parsed.data;
  const supabase = await createClient();
  // RLS จำกัดให้แก้ได้เฉพาะแถวของตัวเอง; ไม่เปลี่ยนประเภท (รายการเดิมผูกกับประเภทนี้อยู่)
  const { data, error } = await supabase.from("categories").update(changes).eq("id", id).select("id");
  if (error) return dbError(error, "update");
  if (!data?.length) return { ok: false, error: "ไม่พบหมวดหมู่ที่ต้องการแก้ไข อาจถูกลบไปแล้ว" };
  refresh();
  return { ok: true };
}

/** จำนวนรายการ/รายการประจำ/งบที่ผูกกับหมวด — ใช้แสดงในหน้ายืนยันลบ */
export async function getCategoryUsage(id: string): Promise<UsageResult> {
  await requireUser();
  const parsedId = categoryIdSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "ไม่พบหมวดหมู่นี้" };

  const supabase = await createClient();
  const countOf = (table: "transactions" | "recurring_transactions" | "budgets") =>
    supabase.from(table).select("id", { count: "exact", head: true }).eq("category_id", parsedId.data);
  const [tx, rec, bud] = await Promise.all([countOf("transactions"), countOf("recurring_transactions"), countOf("budgets")]);

  const failed = tx.error ?? rec.error ?? (bud.error?.code === "42P01" ? null : bud.error); // ยังไม่มีตารางงบ = 0
  if (failed) {
    console.error("[categories:usage]", failed.code, failed.message);
    return { ok: false, error: "ตรวจจำนวนรายการของหมวดนี้ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" };
  }
  return { ok: true, usage: { transactions: tx.count ?? 0, recurring: rec.count ?? 0, budgets: bud.count ?? 0 } };
}

/**
 * ลบหมวด — ถ้าระบุ moveTo จะย้ายรายการและรายการประจำไปหมวดนั้นก่อน
 * (ทำทีละขั้น: ย้าย → ลบ; ถ้าขั้นกลางพลาด รายการที่ย้ายแล้วอยู่หมวดใหม่ถูกต้อง หมวดเดิมยังอยู่ ลองซ้ำได้)
 * ไม่ระบุ moveTo: ฐานข้อมูลตั้ง category_id ของรายการเป็นว่างเอง (FK on delete set null) · งบของหมวดถูกลบตาม (cascade)
 */
export async function deleteCategory(formData: FormData): Promise<CategoryResult> {
  await requireUser();
  const parsed = categoryDeleteSchema.safeParse(formDataToCategoryInput(formData));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrorsOf(parsed.error), error: "ข้อมูลไม่ถูกต้อง" };
  const { id, moveTo } = parsed.data;

  const supabase = await createClient();
  const { data: category, error: findError } = await supabase.from("categories").select("id, type").eq("id", id).maybeSingle();
  if (findError) return dbError(findError, "find");
  if (!category) return { ok: false, error: "ไม่พบหมวดหมู่ที่ต้องการลบ อาจถูกลบไปแล้ว" };

  if (moveTo) {
    if (moveTo === id) return { ok: false, fieldErrors: { moveTo: "เลือกหมวดปลายทางที่ไม่ใช่หมวดที่กำลังลบ" } };
    const { data: target, error: targetError } = await supabase.from("categories").select("id, type").eq("id", moveTo).maybeSingle();
    if (targetError) return dbError(targetError, "target");
    if (!target) return { ok: false, fieldErrors: { moveTo: "ไม่พบหมวดปลายทาง กรุณาเลือกใหม่" } };
    if (target.type !== category.type) return { ok: false, fieldErrors: { moveTo: "ย้ายได้เฉพาะหมวดประเภทเดียวกัน" } };

    const moved = await supabase.from("transactions").update({ category_id: moveTo }).eq("category_id", id);
    if (moved.error) return dbError(moved.error, "move-transactions");
    const movedRec = await supabase.from("recurring_transactions").update({ category_id: moveTo }).eq("category_id", id);
    if (movedRec.error) return dbError(movedRec.error, "move-recurring");
  }

  const { data, error } = await supabase.from("categories").delete().eq("id", id).select("id");
  if (error) return dbError(error, "delete");
  if (!data?.length) return { ok: false, error: "ไม่พบหมวดหมู่ที่ต้องการลบ อาจถูกลบไปแล้ว" };
  refresh();
  return { ok: true };
}
