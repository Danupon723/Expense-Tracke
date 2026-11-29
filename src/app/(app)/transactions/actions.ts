"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  fieldErrorsOf,
  formDataToTransactionInput,
  transactionIdSchema,
  transactionInputSchema,
  type TransactionField,
  type TransactionInput,
} from "@/lib/validation/transaction";

export type ActionResult =
  | { ok: true }
  | { ok: false; error?: string; fieldErrors?: Partial<Record<TransactionField, string>> };

function dbError(error: PostgrestError, action: string): ActionResult {
  console.error(`[transactions:${action}]`, error.code, error.message);
  if (error.code === "42501") {
    return { ok: false, error: "ไม่มีสิทธิ์เข้าถึงข้อมูล กรุณาเข้าสู่ระบบใหม่ หรือแจ้งผู้ดูแลระบบ" };
  }
  return { ok: false, error: "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" };
}

/**
 * ตรวจว่าหมวดหมู่มีอยู่ เป็นของผู้ใช้นี้ (RLS กรองให้) และประเภทตรงกับรายการ
 * คืน null ถ้าผ่าน หรือ ActionResult ถ้าไม่ผ่าน
 */
async function checkCategory(
  supabase: Awaited<ReturnType<typeof createClient>>,
  data: TransactionInput,
): Promise<ActionResult | null> {
  if (!data.categoryId) return null;

  const { data: category, error } = await supabase
    .from("categories")
    .select("type")
    .eq("id", data.categoryId)
    .maybeSingle();

  if (error) return dbError(error, "category");
  if (!category) {
    return { ok: false, fieldErrors: { categoryId: "ไม่พบหมวดหมู่นี้ กรุณาเลือกใหม่" } };
  }
  if (category.type !== data.type) {
    return { ok: false, fieldErrors: { categoryId: "หมวดหมู่ไม่ตรงกับประเภทรายการ" } };
  }
  return null;
}

function toRow(data: TransactionInput) {
  return {
    type: data.type,
    amount: data.amount,
    category_id: data.categoryId,
    occurred_on: data.occurredOn,
    note: data.note,
  };
}

export async function createTransaction(formData: FormData): Promise<ActionResult> {
  const user = await requireUser();

  const parsed = transactionInputSchema.safeParse(formDataToTransactionInput(formData));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrorsOf(parsed.error) };

  const supabase = await createClient();
  const invalid = await checkCategory(supabase, parsed.data);
  if (invalid) return invalid;

  const { error } = await supabase
    .from("transactions")
    .insert({ ...toRow(parsed.data), user_id: user.id });
  if (error) return dbError(error, "create");

  revalidatePath("/transactions");
  return { ok: true };
}

export async function updateTransaction(formData: FormData): Promise<ActionResult> {
  await requireUser();

  const id = transactionIdSchema.safeParse(formData.get("id"));
  if (!id.success) return { ok: false, error: "ไม่พบรายการที่ต้องการแก้ไข" };

  const parsed = transactionInputSchema.safeParse(formDataToTransactionInput(formData));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrorsOf(parsed.error) };

  const supabase = await createClient();
  const invalid = await checkCategory(supabase, parsed.data);
  if (invalid) return invalid;

  // RLS จำกัดให้แก้ได้เฉพาะแถวของตัวเอง — ถ้าไม่ใช่ของเรา จะได้ 0 แถว
  const { data, error } = await supabase
    .from("transactions")
    .update(toRow(parsed.data))
    .eq("id", id.data)
    .select("id");
  if (error) return dbError(error, "update");
  if (!data?.length) return { ok: false, error: "ไม่พบรายการที่ต้องการแก้ไข อาจถูกลบไปแล้ว" };

  revalidatePath("/transactions");
  return { ok: true };
}

export async function deleteTransaction(id: string): Promise<ActionResult> {
  await requireUser();

  const parsedId = transactionIdSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "ไม่พบรายการที่ต้องการลบ" };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", parsedId.data)
    .select("id");
  if (error) return dbError(error, "delete");
  if (!data?.length) return { ok: false, error: "ไม่พบรายการที่ต้องการลบ อาจถูกลบไปแล้ว" };

  revalidatePath("/transactions");
  return { ok: true };
}
