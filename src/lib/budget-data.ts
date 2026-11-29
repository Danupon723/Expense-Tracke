import "server-only";

import type { BudgetLike, ExpenseLike } from "@/lib/budget";
import { monthRange, type YearMonth } from "@/lib/dashboard";
import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** PostgREST ส่งได้สูงสุด 1000 แถวต่อ request โดยค่าเริ่มต้น → ดึงทีละหน้า */
const PAGE_SIZE = 1000;

export type BudgetsResult =
  | { ok: true; budgets: BudgetLike[] }
  /** missing = ตาราง budgets ยังไม่ถูกสร้าง (ยังไม่ได้รัน migration 003) */
  | { ok: false; reason: "missing" | "failed" };

/** งบทั้งหมดของผู้ใช้ — ใช้ client ที่ผูกกับ session (RLS กรองให้) */
export async function fetchBudgets(supabase: Supabase): Promise<BudgetsResult> {
  const { data, error } = await supabase.from("budgets").select("id, category_id, amount");
  if (error) {
    console.error("[budgets:list]", error.code, error.message);
    const missing = error.code === "42P01" || error.code === "PGRST205";
    return { ok: false, reason: missing ? "missing" : "failed" };
  }
  return { ok: true, budgets: data as BudgetLike[] };
}

/** รายจ่ายของเดือน (เฉพาะคอลัมน์ที่ใช้คำนวณงบ) */
export async function fetchMonthExpenses(supabase: Supabase, month: YearMonth): Promise<ExpenseLike[]> {
  const { start, end } = monthRange(month);
  const rows: ExpenseLike[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("transactions")
      .select("type, amount, category_id")
      .eq("type", "expense")
      .gte("occurred_on", start)
      .lt("occurred_on", end)
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...(data as ExpenseLike[]));
    if (data.length < PAGE_SIZE) return rows;
  }
}
