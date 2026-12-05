import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { LoadError } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth";
import { categorySlots } from "@/lib/dashboard";
import { todayInBangkok } from "@/lib/format";
import { generateDueRecurring } from "@/lib/recurring-data";
import {
  applyTxFilters,
  applyTxSort,
  hasActiveFilters,
  isAmountSort,
  pageRange,
  parseTxFilters,
  sumRows,
  toSearchParams,
  type FilteredTotals,
} from "@/lib/tx-filters";
import { createClient } from "@/lib/supabase/server";
import type { Category, Transaction } from "@/types/database";

import { ExportCsv } from "./export-csv";
import { TransactionFilters } from "./transaction-filters";
import { Pagination } from "./pagination";
import { TransactionList } from "./transaction-list";

import { TransactionsSkeleton } from "./skeleton";

export const metadata: Metadata = {
  title: "รายการรับจ่าย",
  description: "เพิ่ม แก้ไข และลบรายการรายรับรายจ่าย",
};

/** Supabase ส่งได้สูงสุด 1000 แถวต่อ request → ดึงทีละหน้าเพื่อรวมยอดของผลที่กรองให้ครบ */
const TOTALS_PAGE = 1000;

export default function TransactionsPage(props: PageProps<"/transactions">) {
  return (
    <Suspense fallback={<TransactionsSkeleton />}>
      <TransactionsContent {...props} />
    </Suspense>
  );
}

async function TransactionsContent({ searchParams }: PageProps<"/transactions">) {
  const filters = parseTxFilters(await searchParams);
  const filtered = hasActiveFilters(filters);
  await requireUser(); // verify JWT ก่อนอ่านข้อมูล (RLS กรองแถวอีกชั้น) — ตัวกรองจาก URL ไม่มี user_id เลย
  await generateDueRecurring(); // สร้างรายการประจำที่ถึงกำหนด — ล้มเหลวก็แค่ log ไม่บล็อกหน้า
  const supabase = await createClient();

  const today = todayInBangkok();
  const { from: rangeFrom, to: rangeTo } = pageRange(filters.page);

  // ยอดรวมของ "ทุกรายการที่ตรงกับตัวกรอง" (ไม่ใช่แค่หน้านี้) — คิดเฉพาะตอนมีตัวกรอง
  const fetchTotals = async (): Promise<FilteredTotals | null> => {
    if (!filtered) return null;
    const rows: { type: "income" | "expense"; amount: number | string }[] = [];
    for (let from = 0; ; from += TOTALS_PAGE) {
      const { data, error } = await applyTxFilters(supabase.from("transactions").select("type, amount"), filters, today)
        .order("id")
        .range(from, from + TOTALS_PAGE - 1);
      if (error) throw error;
      rows.push(...(data as typeof rows));
      if (data.length < TOTALS_PAGE) return sumRows(rows);
    }
  };

  const [categoriesRes, transactionsRes, totalsRes] = await Promise.all([
    supabase.from("categories").select("id, name, type, color, icon").order("name"),
    // กรอง + เรียง + แบ่งหน้าที่ฐานข้อมูล (count: exact ได้จำนวนทั้งหมดที่ตรงกับตัวกรองใน request เดียวกัน)
    applyTxSort(
      applyTxFilters(
        supabase
          .from("transactions")
          .select("id, type, amount, category_id, note, occurred_on, created_at, recurring_id", { count: "exact" }),
        filters,
        today,
      ),
      filters.sort,
    ).range(rangeFrom, rangeTo),
    fetchTotals().then(
      (totals) => ({ totals, error: null as unknown }),
      (error: unknown) => ({ totals: null, error }),
    ),
  ]);

  // หน้าที่ขอเกินจำนวนที่มี (เช่น ลบรายการจนหน้าสุดท้ายหายไป / URL เก่า) → PostgREST ตอบ 416 → กลับไปหน้า 1
  if (transactionsRes.error?.code === "PGRST103" && filters.page > 1) {
    const qs = toSearchParams({ ...filters, page: 1 }).toString();
    redirect(`/transactions${qs ? `?${qs}` : ""}`);
  }

  const error = categoriesRes.error ?? transactionsRes.error ?? (totalsRes.error as { code?: string; message?: string } | null);
  if (error) {
    console.error("[transactions:list]", error.code, error.message);
    return (
      <>
        <PageHeader title="รายการรับจ่าย" />
        <LoadError what="รายการ" />
      </>
    );
  }

  const categories = (categoriesRes.data ?? []) as Category[];
  const count = transactionsRes.count ?? 0;
  const transactions = (transactionsRes.data ?? []).map((t) => ({
    ...t,
    amount: Number(t.amount), // numeric อาจมาเป็น string
  })) as Transaction[];
  // Map ส่งข้ามไป Client Component ไม่ได้ → แปลงเป็น object
  const slots = Object.fromEntries(categorySlots(categories));

  return (
    <>
      <PageHeader
        title="รายการรับจ่าย"
        description={
          filtered
            ? "แสดงเฉพาะรายการที่ตรงกับตัวกรอง — ลิงก์หน้านี้แชร์หรือกดย้อนกลับได้"
            : count > 0
              ? `${count.toLocaleString("th-TH")} รายการ เรียงและกรองได้ตามต้องการ`
              : "บันทึกรายรับรายจ่ายของคุณที่นี่"
        }
      />

      <TransactionFilters filters={filters} categories={categories}>
        <section aria-label="รายการรับจ่าย" className="min-w-0">
          <div className="mb-3 flex justify-end">
            <ExportCsv filters={filters} count={count} />
          </div>
          <TransactionList
            transactions={transactions}
            categories={categories}
            slots={slots}
            today={today}
            totals={totalsRes.totals}
            flat={isAmountSort(filters.sort)}
          />
          <Pagination filters={filters} count={count} />
        </section>
      </TransactionFilters>
    </>
  );
}
