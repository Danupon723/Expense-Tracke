import type { Metadata } from "next";
import { Suspense } from "react";

import { QuickAddButton } from "@/components/quick-add/quick-add-trigger";
import { LoadError } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { categorySlots } from "@/lib/dashboard";
import { todayInBangkok } from "@/lib/format";
import { generateDueRecurring } from "@/lib/recurring-data";
import { applyTxFilters, hasActiveFilters, parseTxFilters, sumRows, type FilteredTotals } from "@/lib/tx-filters";
import { createClient } from "@/lib/supabase/server";
import type { Category, Transaction } from "@/types/database";

import { ExportCsv } from "./export-csv";
import { TransactionFilters } from "./transaction-filters";
import { TransactionList } from "./transaction-list";

export const metadata: Metadata = {
  title: "รายการรับจ่าย",
  description: "เพิ่ม แก้ไข และลบรายการรายรับรายจ่าย",
};

/** จำนวนรายการล่าสุดที่แสดง (ยังไม่มี pagination) */
const LIMIT = 200;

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
  await requireUser(); // verify JWT ก่อนอ่านข้อมูล (RLS กรองแถวอีกชั้น)
  await generateDueRecurring(); // สร้างรายการประจำที่ถึงกำหนด — ล้มเหลวก็แค่ log ไม่บล็อกหน้า
  const supabase = await createClient();

  const today = todayInBangkok();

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
    supabase.from("categories").select("id, name, type").order("name"),
    applyTxFilters(
      supabase
        .from("transactions")
        .select("id, type, amount, category_id, note, occurred_on, created_at, recurring_id"),
      filters,
      today,
    )
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(LIMIT),
    fetchTotals().then(
      (totals) => ({ totals, error: null as unknown }),
      (error: unknown) => ({ totals: null, error }),
    ),
  ]);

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
            : transactions.length > 0
              ? `${transactions.length} รายการล่าสุด จัดกลุ่มตามวัน พร้อมยอดรวมของแต่ละวัน`
              : "บันทึกรายรับรายจ่ายของคุณที่นี่"
        }
        actions={<QuickAddButton showShortcut className="hidden lg:inline-flex" />}
      />

      <div className="mb-4">
        <TransactionFilters filters={filters} categories={categories} />
      </div>

      <section aria-label="รายการรับจ่าย" className="min-w-0">
        <div className="mb-3 flex justify-end">
          <ExportCsv currentMonth={today.slice(0, 7)} />
        </div>
        <TransactionList transactions={transactions} categories={categories} slots={slots} today={today} totals={totalsRes.totals} />
        {transactions.length === LIMIT && (
          <p className="mt-3 text-center text-sm text-ink-soft">
            แสดง {LIMIT} รายการล่าสุด{filtered ? " — ยอดรวมด้านบนนับทุกรายการที่ตรงกับตัวกรอง" : ""}
          </p>
        )}
      </section>
    </>
  );
}

function TransactionsSkeleton() {
  return (
    <SkeletonRegion label="กำลังโหลดรายการ">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="mt-2 h-5 w-72" />
      <Skeleton className="mt-6 h-11 rounded-xl" />
      <div className="mt-4 space-y-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
    </SkeletonRegion>
  );
}
