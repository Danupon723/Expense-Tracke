import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Amount } from "@/components/amount";
import { BudgetProgress } from "@/components/budget-progress";
import { CategoryTile } from "@/components/category-tile";
import { QuickAddButton } from "@/components/quick-add/quick-add-trigger";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ExpenseIcon, IncomeIcon } from "@/components/ui/icons";
import { LoadError } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { buildBudgetRows, type BudgetRow } from "@/lib/budget";
import { fetchBudgets, type BudgetsResult } from "@/lib/budget-data";
import { cn } from "@/lib/cn";
import {
  categorySlots,
  currentYearMonth,
  formatThaiMonth,
  groupByMonth,
  groupExpensesByCategory,
  inMonth,
  lastNMonths,
  monthRange,
  percentChange,
  resolveMonth,
  shiftMonth,
  summarize,
  type TxLike,
} from "@/lib/dashboard";
import { staggerStyle } from "@/lib/stagger";
import { formatThaiDate, todayInBangkok } from "@/lib/format";
import { buildInsights } from "@/lib/insights";
import { generateDueRecurring } from "@/lib/recurring-data";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/types/database";

import { ExpenseDonut, IncomeExpenseBars } from "./charts";
import { InsightsCard } from "./insights-card";
import { StatCard } from "./stat-card";
import { MonthPicker } from "./month-picker";

export const metadata: Metadata = {
  title: "แดชบอร์ด",
  description: "สรุปรายรับ รายจ่าย และยอดคงเหลือรายเดือน พร้อมกราฟสัดส่วนค่าใช้จ่าย",
};

const MONTHS_IN_BAR_CHART = 6;
const RECENT_COUNT = 5;
/** Supabase (PostgREST) ส่งได้สูงสุด 1000 แถวต่อ request โดยค่าเริ่มต้น → ดึงทีละหน้า */
const PAGE_SIZE = 1000;

type RecentTx = { id: string; type: "income" | "expense"; amount: number; category_id: string | null; note: string | null; occurred_on: string };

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
  const months = lastNMonths(month, MONTHS_IN_BAR_CHART); // รวมเดือนก่อนหน้า (ไว้เทียบ) แล้ว
  const prevMonth = shiftMonth(month, -1);

  const supabase = await createClient();
  let transactions: TxLike[];
  let categories: Category[];
  let budgetsRes: BudgetsResult;
  let recent: RecentTx[];
  try {
    const [txs, cats, budgets, recentRes] = await Promise.all([
      fetchTransactions(supabase, monthRange(months[0]).start, monthRange(month).end),
      supabase.from("categories").select("id, name, type, color, icon"),
      fetchBudgets(supabase), // ไม่ throw — ถ้าพัง เฉพาะส่วนงบประมาณแสดงข้อความแทน
      // รายการล่าสุดของเดือนที่เลือก (ไม่เกินสิ้นเดือนนั้น)
      supabase
        .from("transactions")
        .select("id, type, amount, category_id, note, occurred_on")
        .lt("occurred_on", monthRange(month).end)
        .order("occurred_on", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(RECENT_COUNT),
    ]);
    if (cats.error) throw cats.error;
    if (recentRes.error) throw recentRes.error;
    transactions = txs;
    categories = cats.data as Category[];
    budgetsRes = budgets;
    recent = (recentRes.data ?? []).map((r) => ({ ...r, amount: Number(r.amount) })) as RecentTx[];
  } catch (error) {
    const e = error as { code?: string; message?: string };
    console.error("[dashboard]", e.code, e.message);
    return (
      <>
        <PageHeader title="แดชบอร์ด" />
        <LoadError what="แดชบอร์ด" />
      </>
    );
  }

  // รวมยอดฝั่ง server — ส่งไป client เฉพาะข้อมูลสรุป
  const monthTxs = transactions.filter((t) => inMonth(t, month));
  const prevTxs = transactions.filter((t) => inMonth(t, prevMonth));
  const totals = summarize(monthTxs);
  const prevTotals = summarize(prevTxs);
  const hasPrev = prevTxs.length > 0;
  const slices = groupExpensesByCategory(monthTxs, categories);
  const bars = groupByMonth(transactions, months);
  const hasBarData = bars.some((b) => b.income > 0 || b.expense > 0);
  const monthLabel = formatThaiMonth(month);
  const budgetRows = budgetsRes.ok ? buildBudgetRows(budgetsRes.budgets, monthTxs, categories) : [];
  const slotOf = categorySlots(categories);
  const catOf = new Map(categories.map((c) => [c.id, c]));

  return (
    <>
      <PageHeader
        title="แดชบอร์ด"
        description={`สรุปประจำเดือน${monthLabel}`}
        actions={
          <>
            <MonthPicker month={month} currentMonth={currentMonth} />
          </>
        }
      />

      <section aria-label="สรุปยอด" className="grid gap-3 md:grid-cols-3">
        <StatCard
          index={0}
          kind="income"
          label="รายรับรวม"
          value={totals.income}
          change={hasPrev ? percentChange(totals.income, prevTotals.income) : null}
          prevLabel={formatThaiMonth(prevMonth)}
          goodWhenUp
        />
        <StatCard
          index={1}
          kind="expense"
          label="รายจ่ายรวม"
          value={totals.expense}
          change={hasPrev ? percentChange(totals.expense, prevTotals.expense) : null}
          prevLabel={formatThaiMonth(prevMonth)}
          goodWhenUp={false}
        />
        <StatCard
          index={2}
          kind="balance"
          label="คงเหลือ"
          value={totals.balance}
          change={hasPrev ? percentChange(totals.balance, prevTotals.balance) : null}
          prevLabel={formatThaiMonth(prevMonth)}
          goodWhenUp
          note={totals.balance < 0 ? "รายจ่ายมากกว่ารายรับ" : undefined}
        />
      </section>

      {monthTxs.length > 0 && (
        <InsightsCard
          monthLabel={monthLabel}
          insights={buildInsights({ month, today: todayInBangkok(), current: monthTxs, previous: prevTxs, categories })}
        />
      )}

      {monthTxs.length === 0 ? (
        <EmptyState
          className="mt-6"
          title={`ยังไม่มีรายการในเดือน${monthLabel}`}
          description={
            <>
              บันทึกรายรับหรือรายจ่ายรายการแรก แล้วสรุปและกราฟจะปรากฏที่นี่
              <span className="lg:hidden"> — กดปุ่ม + มุมขวาล่างเพื่อเริ่ม</span>
            </>
          }
          action={
            <QuickAddButton className="max-lg:hidden" />
          }
        />
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card as="section" aria-labelledby="donut-heading" lift style={staggerStyle(4)} className="stagger min-w-0">
            <CardHeader title={<span id="donut-heading">สัดส่วนรายจ่ายตามหมวดหมู่</span>} />
            {slices.length > 0 ? (
              <ExpenseDonut slices={slices} total={totals.expense} />
            ) : (
              <p className="py-8 text-center text-ink-soft">เดือนนี้ยังไม่มีรายจ่าย</p>
            )}
          </Card>

          {hasBarData && (
            <Card as="section" aria-labelledby="bars-heading" lift style={staggerStyle(5)} className="stagger min-w-0">
              <CardHeader
                title={<span id="bars-heading">รายรับ vs รายจ่าย {MONTHS_IN_BAR_CHART} เดือนล่าสุด</span>}
                description={`${formatThaiMonth(months[0], "short")} – ${formatThaiMonth(month, "short")}`}
              />
              <IncomeExpenseBars data={bars} />
            </Card>
          )}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <RecentSection recent={recent} catOf={catOf} slotOf={slotOf} />
        <BudgetSection rows={budgetRows} result={budgetsRes} monthLabel={monthLabel} slotOf={slotOf} iconOf={new Map(categories.map((c) => [c.id, c.icon ?? null]))} />
      </div>
    </>
  );
}

function RecentSection({
  recent,
  catOf,
  slotOf,
}: {
  recent: RecentTx[];
  catOf: Map<string, Category>;
  slotOf: Map<string, number>;
}) {
  return (
    <Card as="section" aria-labelledby="recent-heading" lift style={staggerStyle(6)} className="stagger min-w-0">
      <CardHeader
        title={<span id="recent-heading">รายการล่าสุด</span>}
        action={
          <Link href="/transactions" className="shrink-0 text-sm font-medium text-brand-700 hover:underline">
            ดูทั้งหมด
          </Link>
        }
      />
      {recent.length === 0 ? (
        <p className="py-6 text-center text-ink-soft">ยังไม่มีรายการ — เริ่มบันทึกรายการแรกได้เลย</p>
      ) : (
        <ul className="divide-y divide-line">
          {recent.map((t) => {
            const cat = t.category_id ? catOf.get(t.category_id) : undefined;
            const name = cat?.name ?? "ไม่ระบุหมวดหมู่";
            return (
              <li key={t.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <CategoryTile name={name} type={t.type} slot={cat ? slotOf.get(cat.id) : null} icon={cat?.icon} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{name}</p>
                  <p className="truncate text-sm text-ink-soft">
                    {formatThaiDate(t.occurred_on)}
                    {t.note ? ` · ${t.note}` : ""}
                  </p>
                </div>
                <span className={cn("flex items-center gap-1 font-semibold", t.type === "income" ? "text-income-700" : "text-expense-600")}>
                  {t.type === "income" ? <IncomeIcon className="size-4" /> : <ExpenseIcon className="size-4" />}
                  <span className="sr-only">{t.type === "income" ? "รายรับ" : "รายจ่าย"}</span>
                  <Amount value={t.amount} type={t.type} />
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function BudgetSection({
  rows,
  result,
  monthLabel,
  slotOf,
  iconOf,
}: {
  rows: BudgetRow[];
  result: BudgetsResult;
  monthLabel: string;
  slotOf: Map<string, number>;
  iconOf: Map<string, string | null>;
}) {
  const over = rows.filter((r) => r.status === "over").length;
  const warning = rows.filter((r) => r.status === "warning").length;

  return (
    <Card as="section" aria-labelledby="budget-heading" lift style={staggerStyle(7)} className="stagger min-w-0">
      <CardHeader
        title={<span id="budget-heading">งบประมาณ</span>}
        description={rows.length > 0 ? `เดือน${monthLabel}` : undefined}
        action={
          <Link href="/budgets" className="shrink-0 text-sm font-medium text-brand-700 hover:underline">
            {rows.length > 0 ? "จัดการงบ" : "ตั้งงบประมาณ"}
          </Link>
        }
      />

      {!result.ok ? (
        <p className="text-sm text-ink-soft">
          {result.reason === "missing"
            ? "ระบบงบประมาณยังไม่พร้อมใช้งาน"
            : "โหลดข้อมูลงบประมาณไม่สำเร็จ ลองรีเฟรชหน้านี้อีกครั้ง"}
        </p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-ink-soft">
          ยังไม่ได้ตั้งงบประมาณ — ตั้งงบต่อหมวดเพื่อติดตามว่าใช้ไปเท่าไรในแต่ละเดือน
        </p>
      ) : (
        <>
          {(over > 0 || warning > 0) && (
            <p className="mb-4 flex flex-wrap gap-2">
              {over > 0 && <Badge tone="danger">เกินงบ {over} หมวด</Badge>}
              {warning > 0 && <Badge tone="warning">ใกล้เต็มงบ {warning} หมวด</Badge>}
            </p>
          )}
          <ul className="space-y-5">
            {rows.map((r) => (
              <li key={r.id}>
                <BudgetProgress name={r.name} usage={r} tileSlot={slotOf.get(r.categoryId) ?? null} tileIcon={iconOf.get(r.categoryId) ?? null} />
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <SkeletonRegion label="กำลังโหลดแดชบอร์ด">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-2 h-5 w-64" />
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-36 rounded-2xl" />
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-96 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </SkeletonRegion>
  );
}
