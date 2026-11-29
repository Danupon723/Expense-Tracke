import type { NextRequest } from "next/server";

import { getUser } from "@/lib/auth";
import { buildTransactionsCsv, csvFilename, type CsvTransaction } from "@/lib/csv";
import { isYearMonth, monthRange } from "@/lib/dashboard";
import { createClient } from "@/lib/supabase/server";

/** PostgREST ส่งได้สูงสุด 1000 แถวต่อ request โดยค่าเริ่มต้น → ดึงทีละหน้า */
const PAGE_SIZE = 1000;

const text = (body: string, status: number) =>
  new Response(body, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });

/**
 * GET /api/transactions/export?month=YYYY-MM  → รายการของเดือนนั้น
 * GET /api/transactions/export?month=all      → ทุกรายการ
 *
 * ใช้ Supabase client ที่ผูกกับ session ของผู้ใช้ (RLS กรองให้เห็นเฉพาะของตัวเอง)
 */
export async function GET(request: NextRequest) {
  // verify JWT ฝั่ง server — ไม่ login ตอบ 401 (proxy ไม่ redirect เส้นทาง /api/*)
  const user = await getUser();
  if (!user) return text("กรุณาเข้าสู่ระบบก่อนดาวน์โหลด", 401);

  const param = request.nextUrl.searchParams.get("month") ?? "all";
  if (param !== "all" && !isYearMonth(param)) {
    return text("รูปแบบเดือนไม่ถูกต้อง (ต้องเป็น YYYY-MM หรือ all)", 400);
  }
  const month = param === "all" ? null : param;

  const supabase = await createClient();

  const categoriesRes = await supabase.from("categories").select("id, name");
  if (categoriesRes.error) {
    console.error("[export:categories]", categoriesRes.error.code, categoriesRes.error.message);
    return text("ดาวน์โหลดไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", 500);
  }

  const rows: CsvTransaction[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    let query = supabase
      .from("transactions")
      .select("type, amount, category_id, note, occurred_on")
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (month) {
      const { start, end } = monthRange(month);
      query = query.gte("occurred_on", start).lt("occurred_on", end);
    }
    const { data, error } = await query;
    if (error) {
      console.error("[export:transactions]", error.code, error.message);
      return text("ดาวน์โหลดไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", 500);
    }
    rows.push(...(data as CsvTransaction[]));
    if (data.length < PAGE_SIZE) break;
  }

  const names = new Map(categoriesRes.data.map((c) => [c.id as string, c.name as string]));
  const csv = buildTransactionsCsv(rows, names);
  const filename = csvFilename(month);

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
