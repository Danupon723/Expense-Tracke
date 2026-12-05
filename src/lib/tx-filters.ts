// ตัวกรอง/ค้นหา/เรียงลำดับ/แบ่งหน้าของหน้ารายการ — เก็บใน URL
//   ?q=&type=&cat=id1,id2&range=&from=&to=&min=&max=&sort=&page=
// pure function ทั้งหมด (ทดสอบได้) · ตัวกรองถูกใช้ที่ฐานข้อมูล (applyTxFilters) ไม่ใช่แค่ในหน้าจอ → ผลครบแม้รายการเกินที่แสดง
// URL แก้เองได้ จึงตรวจทุกค่าด้วย zod: ค่าที่ผิด → ตกกลับค่าเริ่มต้นของช่องนั้น (ไม่ throw) · ไม่อ่าน user_id จาก URL เลย (RLS คุมเจ้าของข้อมูล)

import { z } from "zod";

import { formatThaiDate, formatTHB } from "./format";
import { addDays } from "./group-days";
import { daysInMonth } from "./recurring";

export const RANGE_PRESETS = ["today", "last7", "month", "lastmonth", "year", "custom"] as const;
export type RangePreset = (typeof RANGE_PRESETS)[number];
export const RANGE_LABELS: Record<RangePreset, string> = {
  today: "วันนี้",
  last7: "7 วันล่าสุด",
  month: "เดือนนี้",
  lastmonth: "เดือนที่แล้ว",
  year: "ปีนี้",
  custom: "กำหนดเอง",
};

export const SORTS = ["date_desc", "date_asc", "amount_desc", "amount_asc"] as const;
export type TxSort = (typeof SORTS)[number];
export const DEFAULT_SORT: TxSort = "date_desc";
export const SORT_LABELS: Record<TxSort, string> = {
  date_desc: "วันที่ ใหม่ → เก่า",
  date_asc: "วันที่ เก่า → ใหม่",
  amount_desc: "จำนวนเงิน มาก → น้อย",
  amount_asc: "จำนวนเงิน น้อย → มาก",
};
/** เรียงตามจำนวนเงิน = ไม่จัดกลุ่มตามวัน (ลำดับในหน้าไม่ใช่ลำดับวัน) */
export const isAmountSort = (s: TxSort) => s === "amount_desc" || s === "amount_asc";

/** หมวด "ไม่ระบุหมวดหมู่" */
export const NO_CATEGORY = "none";
export const MAX_QUERY_LENGTH = 100;
export const MAX_CATEGORIES = 20;
/** จำนวนรายการต่อหน้า */
export const PAGE_SIZE = 50;
const MAX_PAGE = 100_000;
const MAX_AMOUNT = 9_999_999_999.99; // numeric(12,2)

export type TxFilters = {
  q: string;
  type: "income" | "expense" | null;
  /** uuid ของหมวด และ/หรือ "none" (ไม่ระบุหมวด) — เลือกได้หลายหมวด ว่าง = ทุกหมวด */
  categories: string[];
  range: RangePreset | null;
  from: string | null;
  to: string | null;
  min: number | null;
  max: number | null;
  sort: TxSort;
  /** หน้าที่ (เริ่มที่ 1) — ไม่นับเป็นตัวกรอง */
  page: number;
};

export const EMPTY_FILTERS: TxFilters = {
  q: "",
  type: null,
  categories: [],
  range: null,
  from: null,
  to: null,
  min: null,
  max: null,
  sort: DEFAULT_SORT,
  page: 1,
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const NUMBER = /^\d+(\.\d{1,2})?$/;

function isRealDate(v: string): boolean {
  if (!ISO_DATE.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

// schema ต่อช่อง — ทุกช่องมี .catch(ค่าเริ่มต้น) เพื่อให้ URL ที่ผิดไม่ทำให้หน้าพัง
const qSchema = z.preprocess((v) => (typeof v === "string" ? v.trim().slice(0, MAX_QUERY_LENGTH) : ""), z.string()).catch("");
const typeSchema = z.enum(["income", "expense"]).nullable().catch(null);
const categoriesSchema = z
  .preprocess(
    (v) =>
      typeof v === "string"
        ? v
            .split(",")
            .map((x) => x.trim().toLowerCase())
            .filter((x) => x === NO_CATEGORY || UUID.test(x)) // เก็บเฉพาะค่าที่ถูก ทิ้งค่าเสีย
        : [],
    z.array(z.string()),
  )
  .transform((a) => [...new Set(a)].slice(0, MAX_CATEGORIES))
  .catch([]);
const rangeSchema = z.enum(RANGE_PRESETS).nullable().catch(null);
const dateSchema = z.string().refine(isRealDate).nullable().catch(null);
const amountSchema = z
  .preprocess((v) => (typeof v === "string" ? v.trim().replace(/,/g, "") : v), z.string().regex(NUMBER).transform(Number).pipe(z.number().max(MAX_AMOUNT)))
  .nullable()
  .catch(null);
const sortSchema = z.enum(SORTS).catch(DEFAULT_SORT);
const pageSchema = z
  .preprocess((v) => (typeof v === "string" && /^\d{1,6}$/.test(v) ? Number(v) : 1), z.number().int().min(1).max(MAX_PAGE))
  .catch(1);

type Params = Record<string, string | string[] | undefined> | URLSearchParams;

function get(params: Params, key: string): string | undefined {
  if (params instanceof URLSearchParams) return params.get(key) ?? undefined;
  const v = params[key];
  return Array.isArray(v) ? v[0] : v;
}

/** อ่านตัวกรองจาก URL — ค่าที่ผิดรูปแบบตกกลับค่าเริ่มต้น (ไม่ throw) เพราะ URL แก้เองได้ */
export function parseTxFilters(params: Params): TxFilters {
  const q = qSchema.parse(get(params, "q"));
  const type = typeSchema.parse(get(params, "type"));
  const categories = categoriesSchema.parse(get(params, "cat"));

  let range = rangeSchema.parse(get(params, "range"));
  let from = dateSchema.parse(get(params, "from"));
  let to = dateSchema.parse(get(params, "to"));
  if (range && range !== "custom") {
    from = null;
    to = null;
  } else if (!range && (from || to)) {
    range = "custom"; // ใส่วันที่มาตรงๆ ใน URL ก็ถือเป็นกำหนดเอง
  }
  if (from && to && from > to) [from, to] = [to, from];

  let min = amountSchema.parse(get(params, "min"));
  let max = amountSchema.parse(get(params, "max"));
  if (min !== null && max !== null && min > max) [min, max] = [max, min];

  return { q, type, categories, range, from, to, min, max, sort: sortSchema.parse(get(params, "sort")), page: pageSchema.parse(get(params, "page")) };
}

/**
 * ช่วงวันที่ (รวมปลายทั้งสองด้าน) ของพรีเซ็ต ณ วัน `today` (YYYY-MM-DD, เวลาไทย)
 * ใช้เลขเดือนแบบ 1–12 จากสตริงโดยตรง (ไม่ผ่าน Date.getMonth() ที่เริ่มที่ 0) จึงข้ามปี ธ.ค./ม.ค. ได้ถูก
 */
export function dateRangeFor(preset: Exclude<RangePreset, "custom">, today: string): { from: string; to: string } {
  if (preset === "today") return { from: today, to: today };
  if (preset === "last7") return { from: addDays(today, -6), to: today }; // รวมวันนี้ = 7 วัน
  const [y, m] = today.split("-").map(Number);
  if (preset === "year") return { from: `${y}-01-01`, to: `${y}-12-31` };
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
    f.categories.length > 0,
    f.range !== null && (f.range !== "custom" || f.from !== null || f.to !== null),
    f.min !== null || f.max !== null,
  ].filter(Boolean).length;
}
export const hasActiveFilters = (f: TxFilters) => activeFilterCount(f) > 0;

/** ตัวกรอง → query string (เฉพาะค่าที่ตั้ง; ไม่ใส่ค่าว่าง/ค่าเริ่มต้น) เพื่อให้ URL สั้นและแชร์ได้ */
export function toSearchParams(f: TxFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.type) p.set("type", f.type);
  if (f.categories.length > 0) p.set("cat", f.categories.join(","));
  if (f.range) p.set("range", f.range);
  if (f.range === "custom") {
    if (f.from) p.set("from", f.from);
    if (f.to) p.set("to", f.to);
  }
  if (f.min !== null) p.set("min", String(f.min));
  if (f.max !== null) p.set("max", String(f.max));
  if (f.sort !== DEFAULT_SORT) p.set("sort", f.sort);
  if (f.page > 1) p.set("page", String(f.page));
  return p;
}

/** escape ตัวอักษรพิเศษของ LIKE (% _ \) เพื่อให้ค้นเป็นข้อความตรงๆ */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (c) => `\\${c}`);
}

// ---------------------------------------------------------------- query

/** ส่วนของ Supabase query builder ที่ใช้ (ทุกเมธอดคืน builder เดิมให้ต่อได้) */
type FilterBuilder = {
  eq(column: string, value: string): FilterBuilder;
  in(column: string, values: string[]): FilterBuilder;
  is(column: string, value: null): FilterBuilder;
  or(filters: string): FilterBuilder;
  gte(column: string, value: string | number): FilterBuilder;
  lte(column: string, value: string | number): FilterBuilder;
  ilike(column: string, pattern: string): FilterBuilder;
  order(column: string, options: { ascending: boolean }): FilterBuilder;
};

/** ใส่ตัวกรองลงใน query ของ Supabase (ค้นจากบันทึกช่วยจำ / ประเภท / หมวด / ช่วงวันที่ / ช่วงจำนวนเงิน) */
export function applyTxFilters<T>(query: T, f: TxFilters, today: string): T {
  let q = query as unknown as FilterBuilder;
  if (f.q) q = q.ilike("note", `%${escapeLike(f.q)}%`);
  if (f.type) q = q.eq("type", f.type);

  const ids = f.categories.filter((c) => c !== NO_CATEGORY);
  const withNone = f.categories.includes(NO_CATEGORY);
  // ids ผ่าน regex uuid แล้ว (parseTxFilters) จึงต่อเข้า or() ได้โดยไม่มีอักขระพิเศษของ PostgREST
  if (withNone && ids.length > 0) q = q.or(`category_id.is.null,category_id.in.(${ids.join(",")})`);
  else if (withNone) q = q.is("category_id", null);
  else if (ids.length === 1) q = q.eq("category_id", ids[0]);
  else if (ids.length > 1) q = q.in("category_id", ids);

  const { from, to } = resolveDateRange(f, today);
  if (from) q = q.gte("occurred_on", from);
  if (to) q = q.lte("occurred_on", to);
  if (f.min !== null) q = q.gte("amount", f.min);
  if (f.max !== null) q = q.lte("amount", f.max);
  return q as unknown as T;
}

/** ลำดับการเรียง — ใส่ id ท้ายสุดเสมอเพื่อให้ลำดับคงที่ (แบ่งหน้าแล้วรายการไม่ซ้ำ/ไม่หาย) */
export function sortOrder(sort: TxSort): { column: string; ascending: boolean }[] {
  switch (sort) {
    case "date_asc":
      return [
        { column: "occurred_on", ascending: true },
        { column: "created_at", ascending: true },
        { column: "id", ascending: true },
      ];
    case "amount_desc":
    case "amount_asc":
      return [
        { column: "amount", ascending: sort === "amount_asc" },
        { column: "occurred_on", ascending: false },
        { column: "created_at", ascending: false },
        { column: "id", ascending: true },
      ];
    default:
      return [
        { column: "occurred_on", ascending: false },
        { column: "created_at", ascending: false },
        { column: "id", ascending: true },
      ];
  }
}

export function applyTxSort<T>(query: T, sort: TxSort): T {
  let q = query as unknown as FilterBuilder;
  for (const o of sortOrder(sort)) q = q.order(o.column, { ascending: o.ascending });
  return q as unknown as T;
}

// ---------------------------------------------------------------- แบ่งหน้า

/** ช่วงแถว (0-based รวมปลาย) ของหน้านั้น สำหรับ .range(from, to) */
export function pageRange(page: number, size = PAGE_SIZE): { from: number; to: number } {
  const from = (Math.max(1, page) - 1) * size;
  return { from, to: from + size - 1 };
}

export function totalPages(count: number, size = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(count / size));
}

// ---------------------------------------------------------------- ป้ายตัวกรองที่ใช้อยู่ (chip)

export type FilterChip = { key: string; label: string; /** ค่าที่ใส่ทับตัวกรองเมื่อกดลบป้ายนี้ */ clear: Partial<TxFilters> };

/** รายการป้ายของตัวกรองที่ใช้อยู่ — กดลบทีละอัน (ไม่รวมการเรียงลำดับ) */
export function describeFilters(f: TxFilters, categoryNames: ReadonlyMap<string, string>): FilterChip[] {
  const chips: FilterChip[] = [];
  if (f.q) chips.push({ key: "q", label: `ค้นหา “${f.q}”`, clear: { q: "" } });
  if (f.type) chips.push({ key: "type", label: f.type === "income" ? "รายรับ" : "รายจ่าย", clear: { type: null } });
  for (const id of f.categories) {
    chips.push({
      key: `cat:${id}`,
      label: id === NO_CATEGORY ? "ไม่ระบุหมวดหมู่" : (categoryNames.get(id) ?? "หมวดที่ถูกลบ"),
      clear: { categories: f.categories.filter((c) => c !== id) },
    });
  }
  if (f.range && f.range !== "custom") {
    chips.push({ key: "range", label: RANGE_LABELS[f.range], clear: { range: null, from: null, to: null } });
  } else if (f.range === "custom" && (f.from || f.to)) {
    const label =
      f.from && f.to ? `${formatThaiDate(f.from)} – ${formatThaiDate(f.to)}` : f.from ? `ตั้งแต่ ${formatThaiDate(f.from)}` : `ถึง ${formatThaiDate(f.to!)}`;
    chips.push({ key: "range", label, clear: { range: null, from: null, to: null } });
  }
  if (f.min !== null || f.max !== null) {
    const label =
      f.min !== null && f.max !== null ? `${formatTHB(f.min)} – ${formatTHB(f.max)}` : f.min !== null ? `ตั้งแต่ ${formatTHB(f.min)}` : `ไม่เกิน ${formatTHB(f.max!)}`;
    chips.push({ key: "amount", label, clear: { min: null, max: null } });
  }
  return chips;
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
