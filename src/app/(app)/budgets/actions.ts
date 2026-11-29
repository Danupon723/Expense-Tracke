"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { budgetIdSchema, budgetInputSchema } from "@/lib/validation/budget";

export type BudgetActionResult = { ok: true } | { ok: false; error: string };

function dbError(error: PostgrestError, action: string): BudgetActionResult {
  console.error(`[budgets:${action}]`, error.code, error.message);
  if (error.code === "42501") {
    return { ok: false, error: "ไม่มีสิทธิ์เข้าถึงข้อมูล กรุณาเข้าสู่ระบบใหม่" };
  }
  // ตาราง budgets ยังไม่ถูกสร้าง (ยังไม่ได้รัน migration 003)
  if (error.code === "42P01" || error.code === "PGRST205") {
    return { ok: false, error: "ระบบงบประมาณยังไม่พร้อมใช้งาน กรุณาแจ้งผู้ดูแลระบบ" };
  }
  return { ok: false, error: "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" };
}

function revalidate() {
  revalidatePath("/budgets");
  revalidatePath("/dashboard");
}

/** ตั้งหรือแก้งบของหมวด (1 หมวด = 1 งบ → upsert ตาม user_id + category_id) */
export async function saveBudget(formData: FormData): Promise<BudgetActionResult> {
  const user = await requireUser();

  const parsed = budgetInputSchema.safeParse({
    categoryId: formData.get("categoryId"),
    amount: formData.get("amount"),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const supabase = await createClient();

  // หมวดต้องมีอยู่ เป็นของผู้ใช้นี้ (RLS กรองให้) และเป็นหมวดรายจ่าย
  const { data: category, error: categoryError } = await supabase
    .from("categories")
    .select("type")
    .eq("id", parsed.data.categoryId)
    .maybeSingle();
  if (categoryError) return dbError(categoryError, "category");
  if (!category) return { ok: false, error: "ไม่พบหมวดหมู่นี้" };
  if (category.type !== "expense") return { ok: false, error: "ตั้งงบได้เฉพาะหมวดรายจ่าย" };

  const { error } = await supabase.from("budgets").upsert(
    { user_id: user.id, category_id: parsed.data.categoryId, amount: parsed.data.amount },
    { onConflict: "user_id,category_id" },
  );
  if (error) return dbError(error, "save");

  revalidate();
  return { ok: true };
}

export async function deleteBudget(id: string): Promise<BudgetActionResult> {
  await requireUser();

  const parsedId = budgetIdSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "ไม่พบงบประมาณ" };

  const supabase = await createClient();
  const { data, error } = await supabase.from("budgets").delete().eq("id", parsedId.data).select("id");
  if (error) return dbError(error, "delete");
  if (!data?.length) return { ok: false, error: "ไม่พบงบประมาณ อาจถูกลบไปแล้ว" };

  revalidate();
  return { ok: true };
}
