// ฟังก์ชันรวมยอดสำหรับแดชบอร์ด — pure function ไม่แตะฐานข้อมูล (ทดสอบได้ง่าย)
// รวมเงินเป็น "สตางค์" (จำนวนเต็ม) เพื่อเลี่ยงปัญหาทศนิยมของ float เช่น 0.1 + 0.2

import { colorKeyToSlot } from "./category-style";
import { todayInBangkok } from "./format"; // relative: ให้ vitest resolve ได้โดยไม่ต้องตั้ง alias
import type { TransactionType } from "@/lib/validation/transaction";

/** เดือนในรูป "YYYY-MM" */
export type YearMonth = string;

export type TxLike = {
  type: TransactionType;
  amount: number | string;
  category_id: string | null;
  occurred_on: string; // YYYY-MM-DD
};

export type CategoryLike = { id: string; name: string; type: TransactionType; color?: string | null; icon?: string | null };

export type Totals = { income: number; expense: number; balance: number };

export type CategorySlice = {
  key: string; // category id หรือ "uncategorized" / "other"
  name: string;
  amount: number;
  percent: number; // 0–100
  /** ช่องสี 0–7 ตามลำดับคงที่ของหมวด (null = สีเทา: ไม่ระบุ/อื่นๆ) */
  colorSlot: number | null;
};

export type MonthBar = { month: YearMonth; label: string; income: number; expense: number };

export const CATEGORY_COLOR_SLOTS = 8;
export const UNCATEGORIZED_KEY = "uncategorized";
export const OTHER_KEY = "other";

const YM_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

const toSatang = (amount: number | string) => Math.round(Number(amount) * 100);
const toBaht = (satang: number) => satang / 100;

// ---------------------------------------------------------------- เดือน

/**
 * เดือนปัจจุบันตามเวลาประเทศไทย (Asia/Bangkok) — ไม่ใช้ getMonth() / UTC ของเซิร์ฟเวอร์
 * เช่น 2026-10-31T17:00Z คือ 1 พ.ย. 00:00 ในไทย → "2026-11"
 */
export function currentYearMonth(now: Date = new Date()): YearMonth {
  return todayInBangkok(now).slice(0, 7);
}

export function isYearMonth(value: unknown): value is YearMonth {
  return typeof value === "string" && YM_RE.test(value);
}

/** "2026-11" + (-1) → "2026-10" */
export function shiftMonth(ym: YearMonth, delta: number): YearMonth {
  const [y, m] = ym.split("-").map(Number);
  const index = y * 12 + (m - 1) + delta;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  return `${year}-${String(month).padStart(2, "0")}`;
}

/** ช่วงวันที่ของเดือน: start (รวม) ถึง end (ไม่รวม = วันแรกของเดือนถัดไป) */
export function monthRange(ym: YearMonth): { start: string; end: string } {
  return { start: `${ym}-01`, end: `${shiftMonth(ym, 1)}-01` };
}

/** n เดือนล่าสุดจนถึง ym เรียงเก่า → ใหม่ */
export function lastNMonths(ym: YearMonth, n: number): YearMonth[] {
  return Array.from({ length: n }, (_, i) => shiftMonth(ym, i - (n - 1)));
}

/**
 * อ่านค่า ?month= จาก URL — ถ้าไม่มี/ผิดรูปแบบ/เป็นอนาคต ใช้เดือนปัจจุบัน
 * (รับ string | string[] | undefined ตามที่ searchParams ให้มา)
 */
export function resolveMonth(param: unknown, currentMonth: YearMonth): YearMonth {
  const value = Array.isArray(param) ? param[0] : param;
  if (!isYearMonth(value)) return currentMonth;
  return value > currentMonth ? currentMonth : value;
}

const MONTH_SHORT = new Intl.DateTimeFormat("th-TH", { month: "short", year: "2-digit", timeZone: "UTC" });
const MONTH_LONG = new Intl.DateTimeFormat("th-TH", { month: "long", year: "numeric", timeZone: "UTC" });

/** "2026-11" → "พ.ย. 69" (short) หรือ "พฤศจิกายน 2569" (long) */
export function formatThaiMonth(ym: YearMonth, style: "short" | "long" = "long"): string {
  const d = new Date(`${ym}-01T00:00:00Z`);
  return (style === "short" ? MONTH_SHORT : MONTH_LONG).format(d);
}

// ---------------------------------------------------------------- รวมยอด

export function inMonth(tx: Pick<TxLike, "occurred_on">, ym: YearMonth): boolean {
  return tx.occurred_on.slice(0, 7) === ym;
}

/** รายรับรวม / รายจ่ายรวม / คงเหลือ */
export function summarize(transactions: TxLike[]): Totals {
  let income = 0;
  let expense = 0;
  for (const tx of transactions) {
    if (tx.type === "income") income += toSatang(tx.amount);
    else expense += toSatang(tx.amount);
  }
  return { income: toBaht(income), expense: toBaht(expense), balance: toBaht(income - expense) };
}

/**
 * สัดส่วนรายจ่ายแยกหมวด เรียงจากมากไปน้อย
 *
 * สีผูกกับ "หมวด" ไม่ใช่อันดับ: หมวดรายจ่ายเรียงตามชื่อแล้วได้ช่องสี 0..7 คงที่
 * ทุกเดือนสีเดิม — หมวดที่เกิน 8 ช่องรวมเป็น "อื่นๆ" (สีเทา)
 * รายการที่ไม่ได้ระบุหมวด หรือหมวดถูกลบไปแล้ว → "ไม่ระบุหมวดหมู่" (สีเทา)
 */
/**
 * ช่องสี (0–7) ของแต่ละหมวด
 * - หมวดที่ผู้ใช้เลือกสีเอง (color = "c0".."c7") ได้ช่องตามที่เลือก (รายรับก็ได้ — ใช้กับไอคอนบนรายการ)
 * - หมวดรายจ่ายที่เป็น "อัตโนมัติ" ได้ช่องตามลำดับชื่อ เหมือนเดิมทุกประการ (การเปลี่ยนสีหมวดหนึ่งไม่ทำให้หมวดอื่นเปลี่ยนสี)
 *   หมวดอัตโนมัติที่เกิน 8 ไม่มีช่อง (กราฟรวมเป็น "อื่นๆ")
 */
export function categorySlots(categories: CategoryLike[]): Map<string, number> {
  const slots = new Map<string, number>();
  const expenseCategories = categories
    .filter((c) => c.type === "expense")
    .sort((a, b) => a.name.localeCompare(b.name, "th") || a.id.localeCompare(b.id));
  expenseCategories.forEach((c, i) => slots.set(c.id, i));
  for (const c of categories) {
    const chosen = colorKeyToSlot(c.color);
    if (chosen !== null) slots.set(c.id, chosen);
  }
  return slots;
}

export function groupExpensesByCategory(
  transactions: TxLike[],
  categories: CategoryLike[],
): CategorySlice[] {
  const slotOf = categorySlots(categories);
  const nameOf = new Map(categories.map((c) => [c.id, c.name]));

  const sums = new Map<string, number>();
  let total = 0;
  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const satang = toSatang(tx.amount);
    total += satang;

    const slot = tx.category_id ? slotOf.get(tx.category_id) : undefined;
    const key =
      slot === undefined ? UNCATEGORIZED_KEY : slot < CATEGORY_COLOR_SLOTS ? tx.category_id! : OTHER_KEY;
    sums.set(key, (sums.get(key) ?? 0) + satang);
  }
  if (total === 0) return [];

  const slices: CategorySlice[] = [...sums].map(([key, satang]) => ({
    key,
    name:
      key === UNCATEGORIZED_KEY ? "ไม่ระบุหมวดหมู่" : key === OTHER_KEY ? "อื่นๆ" : nameOf.get(key)!,
    amount: toBaht(satang),
    percent: (satang / total) * 100,
    colorSlot: slotOf.get(key) ?? null,
  }));

  // มาก → น้อย; "อื่นๆ"/"ไม่ระบุ" ไว้ท้ายเสมอ
  const isGray = (s: CategorySlice) => s.colorSlot === null;
  return slices.sort((a, b) => Number(isGray(a)) - Number(isGray(b)) || b.amount - a.amount);
}

/** รายรับ/รายจ่ายรายเดือน — เดือนที่ไม่มีรายการได้ 0 (ไม่หายไปจากกราฟ) */
export function groupByMonth(transactions: TxLike[], months: YearMonth[]): MonthBar[] {
  const buckets = new Map(months.map((m) => [m, { income: 0, expense: 0 }]));
  for (const tx of transactions) {
    const bucket = buckets.get(tx.occurred_on.slice(0, 7));
    if (!bucket) continue;
    bucket[tx.type] += toSatang(tx.amount);
  }
  return months.map((month) => {
    const b = buckets.get(month)!;
    return {
      month,
      label: formatThaiMonth(month, "short"),
      income: toBaht(b.income),
      expense: toBaht(b.expense),
    };
  });
}

// ---------------------------------------------------------------- เทียบเดือนก่อน

export type Change = {
  /** up = มากขึ้น, down = น้อยลง, same = เท่าเดิม, none = เดือนก่อนเป็น 0 (เทียบเป็น % ไม่ได้) */
  direction: "up" | "down" | "same" | "none";
  /** เปอร์เซ็นต์ที่เปลี่ยน (ค่าบวกเสมอ ปัดเป็นจำนวนเต็ม; none = 0) */
  percent: number;
};

/** เทียบยอดเดือนนี้กับเดือนก่อน — คิดเป็นสตางค์ ไม่ให้ float เพี้ยน */
export function percentChange(current: number, previous: number): Change {
  const c = toSatang(current);
  const p = toSatang(previous);
  if (c === p) return { direction: "same", percent: 0 };
  if (p === 0) return { direction: "none", percent: 0 };
  const pct = Math.round((Math.abs(c - p) / Math.abs(p)) * 100);
  return { direction: c > p ? "up" : "down", percent: pct };
}
