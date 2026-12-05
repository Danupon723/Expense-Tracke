import type { NextRequest } from "next/server";

import { getUser } from "@/lib/auth";
import { buildTransactionsCsv, csvFilename, csvFilteredFilename, type CsvTransaction } from "@/lib/csv";
import { isYearMonth, monthRange } from "@/lib/dashboard";
import { todayInBangkok } from "@/lib/format";
import { addDays } from "@/lib/group-days";
import { applyTxFilters, applyTxSort, EMPTY_FILTERS, hasActiveFilters, parseTxFilters } from "@/lib/tx-filters";
import { createClient } from "@/lib/supabase/server";

/** PostgREST ส่งได้สูงสุด 1000 แถวต่อ request โดยค่าเริ่มต้น → ดึงทีละหน้า */
const PAGE_SIZE = 1000;

const text = (body: string, status: number) =>
  new Response(body, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });

/**
 * GET /api/transactions/export?{ตัวกรองเดียวกับหน้ารายการ: q type cat range from to min max sort}
 *   → ทุกรายการที่ตรงกับตัวกรอง (ไม่มีตัวกรอง = ทุกรายการ) — ไม่แบ่งหน้า
 * ที่รองรับเดิม: ?month=YYYY-MM (เดือนนั้น) / ?month=all (ทั้งหมด)
 *
 * ใช้ Supabase client ที่ผูกกับ session ของผู้ใช้ (RLS กรองให้เห็นเฉพาะของตัวเอง) — ตัวกรองจาก URL ไม่มี user_id
 */
export async function GET(request: NextRequest) {
  // verify JWT ฝั่ง server — ไม่ login ตอบ 401 (proxy ไม่ redirect เส้นทาง /api/*)
  const user = await getUser();
  if (!user) return text("กรุณาเข้าสู่ระบบก่อนดาวน์โหลด", 401);

  const params = request.nextUrl.searchParams;
  const today = todayInBangkok();
  let filters = parseTxFilters(params); // ค่าผิดรูปแบบตกกลับค่าเริ่มต้น (ไม่ error)
  let legacyMonth: string | null = null;

  const monthParam = params.get("month");
  if (monthParam !== null) {
    if (monthParam !== "all" && !isYearMonth(monthParam)) {
      return text("รูปแบบเดือนไม่ถูกต้อง (ต้องเป็น YYYY-MM หรือ all)", 400);
    }
    if (monthParam === "all") {
      filters = { ...EMPTY_FILTERS };
    } else {
      legacyMonth = monthParam;
      const { start, end } = monthRange(monthParam);
      filters = { ...EMPTY_FILTERS, range: "custom", from: start, to: addDays(end, -1) };
    }
  }

  const supabase = await createClient();

  const categoriesRes = await supabase.from("categories").select("id, name");
  if (categoriesRes.error) {
    console.error("[export:categories]", categoriesRes.error.code, categoriesRes.error.message);
    return text("ดาวน์โหลดไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", 500);
  }

  const rows: CsvTransaction[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await applyTxSort(
      applyTxFilters(supabase.from("transactions").select("type, amount, category_id, note, occurred_on"), filters, today),
      filters.sort,
    ).range(from, from + PAGE_SIZE - 1);
    if (error) {
      console.error("[export:transactions]", error.code, error.message);
      return text("ดาวน์โหลดไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", 500);
    }
    rows.push(...(data as CsvTransaction[]));
    if (data.length < PAGE_SIZE) break;
  }

  const names = new Map(categoriesRes.data.map((c) => [c.id as string, c.name as string]));
  const csv = buildTransactionsCsv(rows, names);
  const filename = legacyMonth || !hasActiveFilters(filters) ? csvFilename(legacyMonth) : csvFilteredFilename(today);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      // ข้อมูลส่วนตัว — ห้าม CDN/browser เก็บ cache
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
