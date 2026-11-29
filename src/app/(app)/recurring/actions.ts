"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { todayInBangkok } from "@/lib/format";
import { generateDueRecurring } from "@/lib/recurring-data";
import { createClient } from "@/lib/supabase/server";
import {
  formDataToRecurringInput,
  recurringIdSchema,
  recurringInputSchema,
  type RecurringField,
  type RecurringInput,
} from "@/lib/validation/recurring";
import { fieldErrorsOf } from "@/lib/validation/transaction";

export type RecurringActionResult =
  | { ok: true; generated?: number }
  | { ok: false; error?: string; fieldErrors?: Partial<Record<RecurringField, string>> };

type Supabase = Awaited<ReturnType<typeof createClient>>;

function dbError(error: PostgrestError, action: string): RecurringActionResult {
  console.error(`[recurring:${action}]`, error.code, error.message);
  if (error.code === "42501") return { ok: false, error: "ไม่มีสิทธิ์เข้าถึงข้อมูล กรุณาเข้าสู่ระบบใหม่" };
  return { ok: false, error: "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" };
}

function revalidate() {
  revalidatePath("/recurring");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
}

/** หมวดต้องมีอยู่ เป็นของผู้ใช้ (RLS กรองให้) และประเภทตรงกับรายการ */
async function checkCategory(supabase: Supabase, data: RecurringInput): Promise<RecurringActionResult | null> {
  if (!data.categoryId) return null;
  const { data: category, error } = await supabase
    .from("categories")
    .select("type")
    .eq("id", data.categoryId)
    .maybeSingle();
  if (error) return dbError(error, "category");
  if (!category) return { ok: false, fieldErrors: { categoryId: "ไม่พบหมวดหมู่นี้ กรุณาเลือกใหม่" } };
  if (category.type !== data.type) return { ok: false, fieldErrors: { categoryId: "หมวดหมู่ไม่ตรงกับประเภทรายการ" } };
  return null;
}

function toRow(d: RecurringInput) {
  return {
    type: d.type,
    amount: d.amount,
    category_id: d.categoryId,
    note: d.note,
    day_of_month: d.dayOfMonth,
    start_date: d.startDate,
    end_date: d.endDate,
  };
}

async function parse(formData: FormData) {
  const parsed = recurringInputSchema.safeParse(formDataToRecurringInput(formData));
  return parsed.success
    ? ({ ok: true, data: parsed.data } as const)
    : ({ ok: false, result: { ok: false, fieldErrors: fieldErrorsOf<RecurringField>(parsed.error) } } as const);
}

export async function createRecurring(formData: FormData): Promise<RecurringActionResult> {
  const user = await requireUser();
  const parsed = await parse(formData);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();
  const invalid = await checkCategory(supabase, parsed.data);
  if (invalid) return invalid;

  const { error } = await supabase.from("recurring_transactions").insert({ ...toRow(parsed.data), user_id: user.id });
  if (error) return dbError(error, "create");

  // วันเริ่มอยู่ในอดีต/วันนี้ → สร้างงวดที่ถึงกำหนดให้ทันที (ล้มเหลวก็ไม่เป็นไร โหลดหน้าครั้งหน้าจะสร้างให้)
  const generated = (await generateDueRecurring()) ?? 0;

  revalidate();
  return { ok: true, generated };
}

/**
 * แก้ไขแม่แบบ — มีผลกับงวดถัดๆ ไปเท่านั้น
 * รายการที่สร้างไปแล้วไม่ถูกแก้ และงวดก่อน last_generated_on ไม่ถูกสร้างย้อนหลัง
 */
export async function updateRecurring(formData: FormData): Promise<RecurringActionResult> {
  await requireUser();
  const id = recurringIdSchema.safeParse(formData.get("id"));
  if (!id.success) return { ok: false, error: "ไม่พบรายการประจำ" };

  const parsed = await parse(formData);
  if (!parsed.ok) return parsed.result;

  const supabase = await createClient();
  const invalid = await checkCategory(supabase, parsed.data);
  if (invalid) return invalid;

  const { data, error } = await supabase
    .from("recurring_transactions")
    .update(toRow(parsed.data))
    .eq("id", id.data)
    .select("id");
  if (error) return dbError(error, "update");
  if (!data?.length) return { ok: false, error: "ไม่พบรายการประจำ อาจถูกลบไปแล้ว" };

  const generated = (await generateDueRecurring()) ?? 0;
  revalidate();
  return { ok: true, generated };
}

/**
 * เปิด/ปิดใช้งาน
 * เปิดกลับมา: ข้ามงวดในช่วงที่ปิดไว้ (เลื่อน last_generated_on มาเป็นเมื่อวาน)
 * ไม่งั้นการเปิดใหม่จะสร้างรายการย้อนหลังของช่วงที่หยุดไว้ทั้งหมด
 */
export async function setRecurringActive(id: string, active: boolean): Promise<RecurringActionResult> {
  await requireUser();
  const parsedId = recurringIdSchema.safeParse(id);
  if (!parsedId.success || typeof active !== "boolean") return { ok: false, error: "ไม่พบรายการประจำ" };

  const supabase = await createClient();
  const patch: { is_active: boolean; last_generated_on?: string } = { is_active: active };

  if (active) {
    const { data: current, error } = await supabase
      .from("recurring_transactions")
      .select("last_generated_on")
      .eq("id", parsedId.data)
      .maybeSingle();
    if (error) return dbError(error, "toggle");
    if (!current) return { ok: false, error: "ไม่พบรายการประจำ" };

    const yesterday = new Date(`${todayInBangkok()}T00:00:00Z`);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const y = yesterday.toISOString().slice(0, 10);
    if (!current.last_generated_on || current.last_generated_on < y) patch.last_generated_on = y;
  }

  const { data, error } = await supabase
    .from("recurring_transactions")
    .update(patch)
    .eq("id", parsedId.data)
    .select("id");
  if (error) return dbError(error, "toggle");
  if (!data?.length) return { ok: false, error: "ไม่พบรายการประจำ" };

  const generated = active ? ((await generateDueRecurring()) ?? 0) : 0;
  revalidate();
  return { ok: true, generated };
}

/** ลบแม่แบบ — รายการที่สร้างไปแล้วยังอยู่ (recurring_id → null) */
export async function deleteRecurring(id: string): Promise<RecurringActionResult> {
  await requireUser();
  const parsedId = recurringIdSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "ไม่พบรายการประจำ" };

  const supabase = await createClient();
  const { data, error } = await supabase.from("recurring_transactions").delete().eq("id", parsedId.data).select("id");
  if (error) return dbError(error, "delete");
  if (!data?.length) return { ok: false, error: "ไม่พบรายการประจำ อาจถูกลบไปแล้ว" };

  revalidate();
  return { ok: true };
}
