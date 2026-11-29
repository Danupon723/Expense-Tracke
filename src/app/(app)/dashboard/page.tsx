import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { BudgetProgress } from "@/components/budget-progress";
import { requireUser } from "@/lib/auth";
import { buildBudgetRows, type BudgetRow } from "@/lib/budget";
import { fetchBudgets, type BudgetsResult } from "@/lib/budget-data";
import { generateDueRecurring } from "@/lib/recurring-data";
import { EXPENSE_COLOR, INCOME_COLOR } from "@/lib/chart-colors";
import {
  currentYearMonth,
  formatThaiMonth,
  groupByMonth,
  groupExpensesByCategory,
  inMonth,
  lastNMonths,
  monthRange,
  resolveMonth,
  summarize,
  type TxLike,
} from "@/lib/dashboard";
import { formatTHB } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/types/database";

import { ExpenseDonut, IncomeExpenseBars } from "./charts";
import { MonthPicker } from "./month-picker";

export const metadata: Metadata = {
  title: "แดชบอร์ด",
  description: "สรุปรายรับ รายจ่าย และยอดคงเหลือรายเดือน พร้อมกราฟสัดส่วนค่าใช้จ่าย",
};

const MONTHS_IN_BAR_CHART = 6;
/** Supabase (PostgREST) ส่งได้สูงสุด 1000 แถวต่อ request โดยค่าเริ่มต้น → ดึงทีละหน้า */
const PAGE_SIZE = 1000;

export default function DashboardPage(props: PageProps<"/dashboard">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent {...props} />
    </Suspense>
  );
}

async function fetchTransactions(
  supabase: Awaited<ReturnType<typeof createClient>>,
  start: string,
  end: string,
): Promise<TxLike[]> {
  const rows: TxLike[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("transactions")
      .select("type, amount, category_id, occurred_on")
      .gte("occurred_on", start)
      .lt("occurred_on", end)
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...(data as TxLike[]));
    if (data.length < PAGE_SIZE) return rows;
  }
}

async function DashboardContent({ searchParams }: PageProps<"/dashboard">) {
  await requireUser(); // verify JWT — query ด้านล่างใช้ session ของผู้ใช้ (RLS กรองแถวให้)
  await generateDueRecurring(); // สร้างรายการประจำที่ถึงกำหนด — ล้มเหลวก็แค่ log ไม่บล็อกหน้า
  const params = await searchParams;

  const currentMonth = currentYearMonth(); // ตามเวลา Asia/Bangkok (ไม่ใช่ UTC ของเซิร์ฟเวอร์)
  const month = resolveMonth(params.month, currentMonth);
  const months = lastNMonths(month, MONTHS_IN_BAR_CHART);

  const supabase = await createClient();
  let transactions: TxLike[];
  let categories: Category[];
  let budgetsRes: BudgetsResult;
  try {
    const [txs, cats, budgets] = await Promise.all([
      fetchTransactions(supabase, monthRange(months[0]).start, monthRange(month).end),
      supabase.from("categories").select("id, name, type"),
      fetchBudgets(supabase), // ไม่ throw — ถ้าพัง เฉพาะส่วนงบประมาณแสดงข้อความแทน
    ]);
    if (cats.error) throw cats.error;
    transactions = txs;
    categories = cats.data as Category[];
    budgetsRes = budgets;
  } catch (error) {
    const e = error as { code?: string; message?: string };
    console.error("[dashboard]", e.code, e.message);
    return (
      <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700">
        โหลดข้อมูลไม่สำเร็จ กรุณารีเฟรชหน้านี้อีกครั้ง
      </p>
    );
  }

  // รวมยอดฝั่ง server — ส่งไป client เฉพาะข้อมูลสรุป
  const monthTxs = transactions.filter((t) => inMonth(t, month));
  const totals = summarize(monthTxs);
  const slices = groupExpensesByCategory(monthTxs, categories);
  const bars = groupByMonth(transactions, months);
  const hasBarData = bars.some((b) => b.income > 0 || b.expense > 0);
  const monthLabel = formatThaiMonth(month);
  const budgetRows = budgetsRes.ok ? buildBudgetRows(budgetsRes.budgets, monthTxs, categories) : [];

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">แดชบอร์ด</h1>
          <p className="text-sm text-zinc-500">สรุปประจำเดือน{monthLabel}</p>
        </div>
        <MonthPicker month={month} currentMonth={currentMonth} />
      </div>

      <section aria-label="สรุปยอด" className="mt-6 grid gap-3 sm:grid-cols-3">
        <StatCard label="รายรับรวม" value={totals.income} color={INCOME_COLOR} />
        <StatCard label="รายจ่ายรวม" value={totals.expense} color={EXPENSE_COLOR} />
        <StatCard
          label="ยอดคงเหลือ"
          value={totals.balance}
          note={totals.balance < 0 ? "รายจ่ายมากกว่ารายรับ" : undefined}
        />
      </section>

      {monthTxs.length === 0 ? (
        <EmptyMonth monthLabel={monthLabel} />
      ) : (
        <section aria-labelledby="donut-heading" className="mt-6 rounded-2xl border border-zinc-200 bg-white p-5">
          <h2 id="donut-heading" className="mb-4 font-semibold text-zinc-900">
            สัดส่วนรายจ่ายตามหมวดหมู่
          </h2>
          {slices.length > 0 ? (
            <ExpenseDonut slices={slices} total={totals.expense} />
          ) : (
            <p className="py-8 text-center text-zinc-500">เดือนนี้ยังไม่มีรายจ่าย</p>
          )}
        </section>
      )}

      <BudgetSection rows={budgetRows} result={budgetsRes} monthLabel={monthLabel} />

      {hasBarData && (
        <section aria-labelledby="bars-heading" className="mt-6 rounded-2xl border border-zinc-200 bg-white p-5">
          <h2 id="bars-heading" className="font-semibold text-zinc-900">
            รายรับ vs รายจ่าย {MONTHS_IN_BAR_CHART} เดือนล่าสุด
          </h2>
          <p className="text-sm text-zinc-500">
            {formatThaiMonth(months[0], "short")} – {formatThaiMonth(month, "short")}
          </p>
          <div className="mt-2">
            <IncomeExpenseBars data={bars} />
          </div>
        </section>
      )}
    </>
  );
}

function BudgetSection({
  rows,
  result,
  monthLabel,
}: {
  rows: BudgetRow[];
  result: BudgetsResult;
  monthLabel: string;
}) {
  const over = rows.filter((r) => r.status === "over").length;
  const warning = rows.filter((r) => r.status === "warning").length;

  return (
    <section aria-labelledby="budget-heading" className="mt-6 rounded-2xl border border-zinc-200 bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="budget-heading" className="font-semibold text-zinc-900">
          งบประมาณ
        </h2>
        <Link href="/budgets" className="text-sm font-medium text-emerald-700 hover:underline">
          {rows.length > 0 ? "จัดการงบ" : "ตั้งงบประมาณ"}
        </Link>
      </div>

      {!result.ok ? (
        <p className="mt-3 text-sm text-zinc-600">
          {result.reason === "missing"
            ? "ระบบงบประมาณยังไม่พร้อมใช้งาน"
            : "โหลดข้อมูลงบประมาณไม่สำเร็จ กรุณารีเฟรชหน้านี้"}
        </p>
      ) : rows.length === 0 ? (
        <p className="mt-3 text-sm text-zinc-600">
          ยังไม่ได้ตั้งงบประมาณ — ตั้งงบต่อหมวดเพื่อติดตามว่าใช้ไปเท่าไรในแต่ละเดือน
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm text-zinc-600">
            เดือน{monthLabel}
            {over > 0 && <span className="font-medium text-red-700"> · ⛔ เกินงบ {over} หมวด</span>}
            {warning > 0 && <span className="font-medium text-amber-800"> · ⚠ ใกล้เต็มงบ {warning} หมวด</span>}
          </p>
          <ul className="mt-4 grid gap-5 md:grid-cols-2">
            {rows.map((r) => (
              <li key={r.id}>
                <BudgetProgress name={r.name} usage={r} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function StatCard({ label, value, color, note }: { label: string; value: number; color?: string; note?: string }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5">
      <p className="flex items-center gap-2 text-sm text-zinc-600">
        {color && <span aria-hidden className="inline-block size-2.5 rounded-sm" style={{ backgroundColor: color }} />}
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-zinc-900">{formatTHB(value)}</p>
      {note && (
        <p className="mt-1 flex items-center gap-1 text-sm font-medium text-red-700">
          <span aria-hidden>▼</span>
          {note}
        </p>
      )}
    </div>
  );
}

function EmptyMonth({ monthLabel }: { monthLabel: string }) {
  return (
    <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
      <p className="text-lg font-medium text-zinc-700">ยังไม่มีรายการในเดือน{monthLabel}</p>
      <p className="mt-1 text-sm text-zinc-500">เพิ่มรายรับหรือรายจ่ายเพื่อดูสรุปและกราฟ</p>
      <Link
        href="/transactions"
        className="mt-5 inline-flex rounded-lg bg-emerald-700 px-4 py-2.5 font-medium text-white transition hover:bg-emerald-800"
      >
        + เพิ่มรายการ
      </Link>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="กำลังโหลดแดชบอร์ด">
      <div className="h-8 w-40 animate-pulse rounded bg-zinc-200" />
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl border border-zinc-200 bg-white" />
        ))}
      </div>
      <div className="mt-6 h-64 animate-pulse rounded-2xl border border-zinc-200 bg-white" />
      <div className="mt-6 h-80 animate-pulse rounded-2xl border border-zinc-200 bg-white" />
      <span className="sr-only">กำลังโหลด...</span>
    </div>
  );
}
