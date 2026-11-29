import { getUser } from "@/lib/auth";
import { todayInBangkok } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

/** PostgREST ส่งได้สูงสุด 1000 แถวต่อ request โดยค่าเริ่มต้น → ดึงทีละหน้า */
const PAGE_SIZE = 1000;

type Supabase = Awaited<ReturnType<typeof createClient>>;

const TABLES = {
  categories: "id, name, type, created_at",
  transactions: "id, type, amount, category_id, note, occurred_on, recurring_id, created_at",
  budgets: "id, category_id, amount, created_at",
  recurring_transactions:
    "id, type, amount, category_id, note, day_of_month, start_date, end_date, is_active, last_generated_on, created_at",
} as const;

type TableName = keyof typeof TABLES;

/** ดึงทุกแถวของตาราง ผ่าน client ที่ผูกกับ session — RLS ให้เห็นเฉพาะของผู้ใช้คนนี้ */
async function fetchAll(supabase: Supabase, table: TableName) {
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from(table)
      .select(TABLES[table])
      .order("created_at")
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw Object.assign(new Error(error.message), { code: error.code, table });
    rows.push(...((data ?? []) as unknown as Record<string, unknown>[]));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}

const text = (body: string, status: number) =>
  new Response(body, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });

/**
 * GET /api/account/export → ไฟล์ JSON ของข้อมูลทั้งหมดของผู้ใช้ปัจจุบัน
 * ตรวจ JWT ฝั่ง server (ไม่ login = 401) และไม่ใช้ service role — RLS กรองข้อมูลให้
 */
export async function GET() {
  const user = await getUser();
  if (!user) return text("กรุณาเข้าสู่ระบบก่อนดาวน์โหลด", 401);

  const supabase = await createClient();
  try {
    const [categories, transactions, budgets, recurring_transactions] = await Promise.all([
      fetchAll(supabase, "categories"),
      fetchAll(supabase, "transactions"),
      fetchAll(supabase, "budgets"),
      fetchAll(supabase, "recurring_transactions"),
    ]);

    const body = {
      app: "Expense Tracker",
      format_version: 1,
      exported_at: new Date().toISOString(),
      user: { id: user.id, email: user.email },
      counts: {
        categories: categories.length,
        transactions: transactions.length,
        budgets: budgets.length,
        recurring_transactions: recurring_transactions.length,
      },
      categories,
      transactions,
      budgets,
      recurring_transactions,
    };

    return new Response(JSON.stringify(body, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="expense-tracker-export-${todayInBangkok()}.json"`,
        // ข้อมูลส่วนตัว — ห้าม CDN/browser เก็บ cache
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    const e = error as { code?: string; message?: string; table?: string };
    console.error("[account:export]", e.table, e.code, e.message);
    return text("ส่งออกข้อมูลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", 500);
  }
}
