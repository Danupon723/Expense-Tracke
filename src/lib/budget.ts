// คำนวณการใช้งบ — pure function (ทดสอบได้) ใช้ทั้ง /dashboard และ /budgets
// คิดเป็นสตางค์ (จำนวนเต็ม) เพื่อเลี่ยงปัญหาทศนิยมของ float

export const WARNING_PERCENT = 80;

/**
 * ok      — ใช้ไปน้อยกว่า 80%
 * warning — ใช้ไป 80–100% (ใกล้เต็ม / ใช้ครบพอดี)
 * over    — ใช้เกินงบ (> 100%)
 */
export type BudgetStatus = "ok" | "warning" | "over";

export type BudgetUsage = {
  budget: number;
  spent: number;
  /** spent / budget × 100 (ไม่ปัด, เกิน 100 ได้) */
  percent: number;
  /** ความยาวแถบ 0–100 */
  barPercent: number;
  /** งบที่เหลือ (ติดลบ = เกินงบ) */
  remaining: number;
  status: BudgetStatus;
};

const toSatang = (n: number | string) => Math.round(Number(n) * 100);

export function budgetUsage(spent: number | string, budget: number | string): BudgetUsage {
  const s = Math.max(0, toSatang(spent));
  const b = toSatang(budget);
  if (!(b > 0)) throw new Error("budget must be > 0");

  const percent = (s / b) * 100;
  const status: BudgetStatus = s > b ? "over" : percent >= WARNING_PERCENT ? "warning" : "ok";

  return {
    budget: b / 100,
    spent: s / 100,
    percent,
    barPercent: Math.min(100, percent),
    remaining: (b - s) / 100,
    status,
  };
}

/** แสดงเปอร์เซ็นต์: ปัดลง (79.99 → "79%" ไม่ให้ดูเหมือนถึง 80 แล้ว) แต่ > 0 เล็กๆ แสดง "<1%" */
export function formatBudgetPercent(percent: number): string {
  if (percent > 0 && percent < 1) return "<1%";
  return `${Math.floor(percent).toLocaleString("th-TH")}%`;
}

export type BudgetLike = { id: string; category_id: string; amount: number | string };
export type ExpenseLike = { type: "income" | "expense"; amount: number | string; category_id: string | null };
export type CategoryNameLike = { id: string; name: string };

export type BudgetRow = BudgetUsage & { id: string; categoryId: string; name: string };

const SEVERITY: Record<BudgetStatus, number> = { over: 0, warning: 1, ok: 2 };

/**
 * รวมรายจ่ายของเดือนต่อหมวด แล้วจับคู่กับงบ
 * เรียง: เกินงบ → ใกล้เต็ม → ปกติ, ในกลุ่มเดียวกันเรียงตาม % มาก → น้อย
 */
export function buildBudgetRows(
  budgets: BudgetLike[],
  monthTransactions: ExpenseLike[],
  categories: CategoryNameLike[],
): BudgetRow[] {
  const spentByCategory = new Map<string, number>();
  for (const t of monthTransactions) {
    if (t.type !== "expense" || !t.category_id) continue;
    spentByCategory.set(t.category_id, (spentByCategory.get(t.category_id) ?? 0) + toSatang(t.amount));
  }
  const nameOf = new Map(categories.map((c) => [c.id, c.name]));

  return budgets
    .map((b) => ({
      id: b.id,
      categoryId: b.category_id,
      name: nameOf.get(b.category_id) ?? "หมวดหมู่",
      ...budgetUsage((spentByCategory.get(b.category_id) ?? 0) / 100, b.amount),
    }))
    .sort((a, b) => SEVERITY[a.status] - SEVERITY[b.status] || b.percent - a.percent);
}
