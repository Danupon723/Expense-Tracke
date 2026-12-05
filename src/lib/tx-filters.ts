// ตัวกรอง/ค้นหาในหน้ารายการ — เก็บใน URL (?q=&type=&cat=&range=&from=&to=&min=&max=)
// pure function ทั้งหมด (ทดสอบได้) · ตัวกรองถูกใช้ที่ฐานข้อมูล (applyTxFilters) ไม่ใช่แค่ในหน้าจอ → ผลครบแม้รายการเกินที่แสดง

import { daysInMonth } from "./recurring";
import { addDays } from "./group-days";

export type RangePreset = "today" | "week" | "month" | "lastmonth" | "custom";
export const RANGE_PRESETS: RangePreset[] = ["today", "week", "month", "lastmonth", "custom"];
export const RANGE_LABELS: Record<RangePreset, string> = {
  today: "วันนี้",
  week: "สัปดาห์นี้",
  month: "เดือนนี้",
  lastmonth: "เดือนก่อน",
  custom: "กำหนดเอง",
};

/** หมวด "ไม่ระบุหมวดหมู่" */
export const NO_CATEGORY = "none";
export const MAX_QUERY_LENGTH = 100;

export type TxFilters = {
  q: string;
  type: "income" | "expense" | null;
  /** uuid ของหมวด หรือ "none" (ไม่ระบุหมวด) */
  category: string | null;
  range: RangePreset | null;
  from: string | null;
  to: string | null;
  min: number | null;
  max: number | null;
};

export const EMPTY_FILTERS: TxFilters = { q: "", type: null, category: null, range: null, from: null, to: null, min: null, max: null };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const NUMBER = /^\d+(\.\d{1,2})?$/;

type Params = Record<string, string | string[] | undefined> | URLSearchParams;

function get(params: Params, key: string): string | undefined {
  if (params instanceof URLSearchParams) return params.get(key) ?? undefined;
  const v = params[key];
  return Array.isArray(v) ? v[0] : v;
}

function realDate(v: string | undefined): string | null {
  if (!v || !ISO_DATE.test(v)) return null;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v ? v : null;
}

function amountParam(v: string | undefined): number | null {
  if (!v) return null;
  const s = v.trim().replace(/,/g, "");
  return NUMBER.test(s) ? Number(s) : null;
}

/** อ่านตัวกรองจาก URL — ค่าที่ผิดรูปแบบถูกมองข้าม (ไม่ throw) เพราะ URL แก้เองได้ */
export function parseTxFilters(params: Params): TxFilters {
  const q = (get(params, "q") ?? "").trim().slice(0, MAX_QUERY_LENGTH);
  const typeRaw = get(params, "type");
  const type = typeRaw === "income" || typeRaw === "expense" ? typeRaw : null;
  const catRaw = get(params, "cat");
  const category = catRaw === NO_CATEGORY ? NO_CATEGORY : catRaw && UUID.test(catRaw) ? catRaw.toLowerCase() : null;

  const rangeRaw = get(params, "range");
  let range = (RANGE_PRESETS as string[]).includes(rangeRaw ?? "") ? (rangeRaw as RangePreset) : null;
  let from = realDate(get(params, "from"));
  let to = realDate(get(params, "to"));
  if (range && range !== "custom") {
    from = null;
    to = null;
  } else if (!range && (from || to)) {
    range = "custom"; // ใส่วันที่มาตรงๆ ใน URL ก็ถือเป็นกำหนดเอง
  }
  if (from && to && from > to) [from, to] = [to, from];

  let min = amountParam(get(params, "min"));
  let max = amountParam(get(params, "max"));
  if (min !== null && max !== null && min > max) [min, max] = [max, min];

  return { q, type, category, range, from, to, min, max };
}

/** ช่วงวันที่ (รวมปลายทั้งสองด้าน) ของพรีเซ็ต ณ วัน `today` (YYYY-MM-DD, เวลาไทย) — สัปดาห์เริ่มวันจันทร์ */
export function dateRangeFor(preset: Exclude<RangePreset, "custom">, today: string): { from: string; to: string } {
  if (preset === "today") return { from: today, to: today };
  if (preset === "week") {
    const dow = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0 = อาทิตย์
    const sinceMonday = (dow + 6) % 7;
    const monday = addDays(today, -sinceMonday);
    return { from: monday, to: addDays(monday, 6) };
  }
  const [y, m] = today.split("-").map(Number);
  const [year, month] = preset === "month" ? [y, m] : m === 1 ? [y - 1, 12] : [y, m - 1];
  const pad = (n: number) => String(n).padStart(2, "0");
  return { from: `${year}-${pad(month)}-01`, to: `${year}-${pad(month)}-${pad(daysInMonth(year, month))}` };
}

/** ช่วงวันที่ที่ใช้จริง (null = ไม่จำกัดด้านนั้น) */
export function resolveDateRange(f: TxFilters, today: string): { from: string | null; to: string | null } {
  if (f.range && f.range !== "custom") return dateRangeFor(f.range, today);
  return { from: f.from, to: f.to };
}

export function activeFilterCount(f: TxFilters): number {
  return [
    f.q !== "",
    f.type !== null,
    f.category !== null,
    f.range !== null && (f.range !== "custom" || f.from !== null || f.to !== null),
    f.min !== null || f.max !== null,
  ].filter(Boolean).length;
}
export const hasActiveFilters = (f: TxFilters) => activeFilterCount(f) > 0;

/** ตัวกรอง → query string (เฉพาะค่าที่ตั้ง; ไม่ใส่ค่าว่าง) เพื่อให้ URL สั้นและแชร์ได้ */
export function toSearchParams(f: TxFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.type) p.set("type", f.type);
  if (f.category) p.set("cat", f.category);
  if (f.range) p.set("range", f.range);
  if (f.range === "custom") {
    if (f.from) p.set("from", f.from);
    if (f.to) p.set("to", f.to);
  }
  if (f.min !== null) p.set("min", String(f.min));
  if (f.max !== null) p.set("max", String(f.max));
  return p;
}

/** escape ตัวอักษรพิเศษของ LIKE (% _ \) เพื่อให้ค้นเป็นข้อความตรงๆ */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** ส่วนของ Supabase query builder ที่ใช้ (ทุกเมธอดคืน builder เดิมให้ต่อได้) */
type FilterBuilder = {
  eq(column: string, value: string): FilterBuilder;
  is(column: string, value: null): FilterBuilder;
  gte(column: string, value: string | number): FilterBuilder;
  lte(column: string, value: string | number): FilterBuilder;
  ilike(column: string, pattern: string): FilterBuilder;
};

/** ใส่ตัวกรองลงใน query ของ Supabase (ค้นจากบันทึกช่วยจำ / ประเภท / หมวด / ช่วงวันที่ / ช่วงจำนวนเงิน) */
export function applyTxFilters<T>(query: T, f: TxFilters, today: string): T {
  let q = query as unknown as FilterBuilder;
  if (f.q) q = q.ilike("note", `%${escapeLike(f.q)}%`);
  if (f.type) q = q.eq("type", f.type);
  if (f.category === NO_CATEGORY) q = q.is("category_id", null);
  else if (f.category) q = q.eq("category_id", f.category);
  const { from, to } = resolveDateRange(f, today);
  if (from) q = q.gte("occurred_on", from);
  if (to) q = q.lte("occurred_on", to);
  if (f.min !== null) q = q.gte("amount", f.min);
  if (f.max !== null) q = q.lte("amount", f.max);
  return q as unknown as T;
}

// ---------------------------------------------------------------- ยอดรวมของผลที่กรอง

export type FilteredTotals = { count: number; income: number; expense: number };

type AmountRow = { type: "income" | "expense"; amount: number | string };

/** รวมยอดเป็นสตางค์ (ไม่ให้ float เพี้ยน) */
export function sumRows(rows: AmountRow[]): FilteredTotals {
  let income = 0;
  let expense = 0;
  for (const r of rows) {
    const satang = Math.round(Number(r.amount) * 100);
    if (r.type === "income") income += satang;
    else expense += satang;
  }
  return { count: rows.length, income: income / 100, expense: expense / 100 };
}

/** ยอดรวมหลังหักรายการที่รอลบ (ซ่อนไว้ระหว่างรอ "เลิกทำ") */
export function subtractRows(totals: FilteredTotals, removed: AmountRow[]): FilteredTotals {
  const r = sumRows(removed);
  return {
    count: Math.max(0, totals.count - r.count),
    income: Math.round((totals.income - r.income) * 100) / 100,
    expense: Math.round((totals.expense - r.expense) * 100) / 100,
  };
}
