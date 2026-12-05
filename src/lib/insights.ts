// ข้อมูลเชิงลึก (Insights) ของแดชบอร์ด — คำนวณฝั่ง server จากรายการที่ดึงมาแล้ว (pure function)
// คืนเป็นข้อมูลเชิงโครงสร้าง ไม่ฝังจำนวนเงินลงในข้อความ เพื่อให้หน้าจอแสดงผ่าน <Amount> (รองรับโหมดซ่อนยอด)

import { percentChange, summarize, type CategoryLike, type Change, type TxLike, type YearMonth } from "./dashboard";
import { daysInMonth } from "./recurring";

export type Insights = {
  /** หมวดที่ใช้จ่ายสูงสุด (ไม่นับ "ไม่ระบุหมวด" ถ้ามีหมวดอื่น) — null ถ้าไม่มีรายจ่าย */
  topCategory: { id: string | null; name: string; amount: number; sharePercent: number } | null;
  /** เฉลี่ยรายจ่ายต่อวัน (หารด้วยจำนวนวันที่ผ่านไปแล้วของเดือน) — null ถ้าไม่มีรายจ่าย */
  dailyAverage: { amount: number; days: number; isPartialMonth: boolean } | null;
  /** อัตราการออม = (รายรับ − รายจ่าย) ÷ รายรับ × 100 — null ถ้าไม่มีรายรับ (หารไม่ได้) */
  savingsRate: { percent: number } | null;
  /** รายจ่ายเดือนนี้เทียบเดือนก่อน — null ถ้าเดือนก่อนไม่มีรายการเลย */
  expenseChange: Change | null;
};

/** จำนวนวันที่นับเฉลี่ย: เดือนปัจจุบัน = วันที่ของวันนี้, เดือนที่ผ่านมา = ทั้งเดือน, เดือนอนาคต = 0 */
export function daysElapsedIn(month: YearMonth, today: string): number {
  const [y, m] = month.split("-").map(Number);
  const total = daysInMonth(y, m);
  const currentMonth = today.slice(0, 7);
  if (month < currentMonth) return total;
  if (month > currentMonth) return 0;
  return Math.min(Number(today.slice(8, 10)), total);
}

export function buildInsights(input: {
  month: YearMonth;
  today: string;
  /** รายการของเดือนที่เลือก */
  current: TxLike[];
  /** รายการของเดือนก่อนหน้า */
  previous: TxLike[];
  categories: CategoryLike[];
}): Insights {
  const { month, today, current, previous, categories } = input;
  const totals = summarize(current);
  const prevTotals = summarize(previous);

  // หมวดสูงสุด — รวมเป็นสตางค์
  const satangByCat = new Map<string | null, number>();
  for (const t of current) {
    if (t.type !== "expense") continue;
    const known = t.category_id && categories.some((c) => c.id === t.category_id) ? t.category_id : null;
    satangByCat.set(known, (satangByCat.get(known) ?? 0) + Math.round(Number(t.amount) * 100));
  }
  const ranked = [...satangByCat].sort(([ka, a], [kb, b]) => b - a || String(ka).localeCompare(String(kb)));
  // "ไม่ระบุหมวด" ไม่ใช่ข้อมูลที่ใช้ตัดสินใจได้ → เลือกหมวดจริงก่อน ถ้ามี
  const top = ranked.find(([id]) => id !== null) ?? ranked[0];
  const topCategory = top
    ? {
        id: top[0],
        name: top[0] ? (categories.find((c) => c.id === top[0])?.name ?? "ไม่ระบุหมวดหมู่") : "ไม่ระบุหมวดหมู่",
        amount: top[1] / 100,
        sharePercent: Math.round((top[1] / Math.round(totals.expense * 100)) * 100),
      }
    : null;

  const days = daysElapsedIn(month, today);
  const dailyAverage =
    totals.expense > 0 && days > 0
      ? {
          amount: Math.round((Math.round(totals.expense * 100) / days)) / 100,
          days,
          isPartialMonth: days < daysInMonth(...(month.split("-").map(Number) as [number, number])),
        }
      : null;

  const savingsRate = totals.income > 0 ? { percent: Math.round((totals.balance / totals.income) * 100) } : null;
  const expenseChange = previous.length > 0 ? percentChange(totals.expense, prevTotals.expense) : null;

  return { topCategory, dailyAverage, savingsRate, expenseChange };
}

/** ข้อความอธิบายอัตราการออม (ภาษาไทย อ่านง่าย) */
export function savingsRateText(percent: number): { tone: "good" | "ok" | "bad"; text: string } {
  if (percent < 0) return { tone: "bad", text: "ใช้จ่ายมากกว่ารายรับ" };
  if (percent === 0) return { tone: "ok", text: "รายรับเท่ากับรายจ่ายพอดี" };
  if (percent >= 20) return { tone: "good", text: "ออมได้ดี" };
  if (percent >= 10) return { tone: "ok", text: "ออมได้พอสมควร" };
  return { tone: "ok", text: "ออมได้เล็กน้อย" };
}

/** ข้อความเทียบรายจ่ายกับเดือนก่อน เช่น "ใช้มากกว่าเดือนก่อน 12%" */
export function expenseChangeText(change: Change): string {
  switch (change.direction) {
    case "up":
      return `ใช้มากกว่าเดือนก่อน ${change.percent}%`;
    case "down":
      return `ใช้น้อยกว่าเดือนก่อน ${change.percent}%`;
    case "same":
      return "ใช้เท่ากับเดือนก่อน";
    case "none":
      return "เดือนก่อนไม่มีรายจ่ายให้เทียบ";
  }
}
