"use client";

import { BottomNav } from "@/components/bottom-nav";
import { BudgetProgress } from "@/components/budget-progress";
import { PrivacyToggle } from "@/components/privacy-toggle";
import { Sidebar } from "@/components/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { ThemeButton } from "@/components/theme-button";
import { QuickAddButton } from "@/components/quick-add/quick-add-trigger";
import { ExportCsv } from "../../(app)/transactions/export-csv";
import { LogoMark } from "@/components/app-logo";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { UserMenu } from "@/components/user-menu";
import { budgetUsage } from "@/lib/budget";
import { groupByMonth, groupExpensesByCategory, percentChange, categorySlots, type CategoryLike, type TxLike } from "@/lib/dashboard";
import { cn } from "@/lib/cn";

import { ExpenseDonut, IncomeExpenseBars } from "../../(app)/dashboard/charts";
import { StatCard } from "../../(app)/dashboard/stat-card";
import { RecurringList } from "../../(app)/recurring/recurring-list";
import { TransactionList } from "../../(app)/transactions/transaction-list";
import { TransactionForm } from "../../(app)/transactions/transaction-form";
import { TransactionFilters } from "../../(app)/transactions/transaction-filters";
import { CategoryManager } from "../../(app)/categories/category-manager";
import { CategoryForm } from "../../(app)/categories/category-form";
import { InsightsCard } from "../../(app)/dashboard/insights-card";
import { QuickAddFab } from "@/components/quick-add/quick-add-trigger";
import { EMPTY_FILTERS } from "@/lib/tx-filters";
import type { Category, Recurring, Transaction } from "@/types/database";

const cats: Category[] = [
  { id: "c-food", name: "อาหาร", type: "expense" },
  { id: "c-travel", name: "เดินทาง", type: "expense" },
  { id: "c-home", name: "ที่พัก", type: "expense" },
  { id: "c-shop", name: "ช้อปปิ้ง", type: "expense" },
  { id: "c-health", name: "สุขภาพ", type: "expense" },
  { id: "c-salary", name: "เงินเดือน", type: "income" },
  { id: "c-extra", name: "รายได้เสริม", type: "income" },
];
const today = "2026-12-05";
const tx = (id: string, type: "income" | "expense", amount: number, cat: string | null, date: string, note: string | null = null, rec: string | null = null): Transaction => ({
  id, type, amount, category_id: cat, note, occurred_on: date, created_at: date, recurring_id: rec,
});
const txs: Transaction[] = [
  tx("1", "expense", 65, "c-food", "2026-12-05", "กาแฟ"),
  tx("2", "expense", 320, "c-food", "2026-12-05", "ข้าวเที่ยง + ขนม"),
  tx("3", "income", 1500, "c-extra", "2026-12-05", "งานฟรีแลนซ์"),
  tx("4", "expense", 1250, "c-travel", "2026-12-04", "เติมน้ำมัน"),
  tx("5", "expense", 8500, "c-home", "2026-12-01", "ค่าเช่าห้อง", "r1"),
  tx("6", "income", 35000, "c-salary", "2026-11-30", null, "r2"),
  tx("7", "expense", 890, null, "2026-11-30", "ไม่ได้ระบุหมวด"),
];
const rec: Recurring[] = [
  { id: "r1", type: "expense", amount: 8500, category_id: "c-home", note: "ค่าเช่าห้อง", day_of_month: 1, start_date: "2026-01-01", end_date: null, is_active: true, last_generated_on: "2026-12-01" },
  { id: "r2", type: "income", amount: 35000, category_id: "c-salary", note: null, day_of_month: 30, start_date: "2026-01-30", end_date: null, is_active: true, last_generated_on: "2026-11-30" },
  { id: "r3", type: "expense", amount: 199, category_id: null, note: "สตรีมมิ่ง", day_of_month: 15, start_date: "2026-03-15", end_date: null, is_active: false, last_generated_on: null },
];
const slots = Object.fromEntries(categorySlots(cats as CategoryLike[]));

const dashTx: TxLike[] = [
  ...["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"].flatMap((m, i) => [
    { type: "income" as const, amount: 35000 + i * 1500, category_id: "c-salary", occurred_on: `${m}-28` },
    { type: "expense" as const, amount: 14000 + ((i * 3700) % 9000), category_id: "c-food", occurred_on: `${m}-10` },
    { type: "expense" as const, amount: 8500, category_id: "c-home", occurred_on: `${m}-01` },
    { type: "expense" as const, amount: 3200 + i * 300, category_id: "c-travel", occurred_on: `${m}-12` },
    { type: "expense" as const, amount: 1800, category_id: "c-shop", occurred_on: `${m}-20` },
  ]),
];
const dec = dashTx.filter((t) => t.occurred_on.startsWith("2026-12"));
const slices = groupExpensesByCategory(dec, cats as CategoryLike[]);
const bars = groupByMonth(dashTx, ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"]);
const expenseTotal = dec.filter((t) => t.type === "expense").reduce((a, t) => a + Number(t.amount), 0);

export function PagesPreview({ theme }: { theme: "light" | "dark" | null }) {
  return (
    <div className={cn("flex min-h-dvh flex-col bg-canvas text-ink lg:pl-64", theme && `${theme} sg-${theme}`)}>
      <Sidebar />
      <header className="safe-top sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-gutter">
          <LogoMark className="lg:hidden" />
          <QuickAddButton showShortcut className="max-lg:hidden" />
          <div className="flex shrink-0 items-center gap-2">
            <ThemeButton className="lg:hidden" />
            <div className="hidden lg:block">
              <ThemeToggle compact />
            </div>
            <PrivacyToggle className="max-lg:hidden" />
            <UserMenu email="somchai@example.com" />
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-gutter pb-[calc(9rem+env(safe-area-inset-bottom))] pt-6 lg:pb-12">
        <PageHeader title="แดชบอร์ด" description="สรุปประจำเดือนธันวาคม 2569 (ข้อมูลจำลอง)" />
        <section className="grid gap-3 md:grid-cols-3">
          <StatCard kind="income" label="รายรับรวม" value={36500} change={percentChange(36500, 35000)} prevLabel="พฤศจิกายน 2569" goodWhenUp />
          <StatCard kind="expense" label="รายจ่ายรวม" value={expenseTotal} change={percentChange(expenseTotal, 20000)} prevLabel="พฤศจิกายน 2569" goodWhenUp={false} />
          <StatCard kind="balance" label="คงเหลือ" value={36500 - expenseTotal} change={percentChange(36500 - expenseTotal, 15000)} prevLabel="พฤศจิกายน 2569" goodWhenUp />
        </section>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="สัดส่วนรายจ่ายตามหมวดหมู่" />
            <ExpenseDonut slices={slices} total={expenseTotal} />
          </Card>
          <Card>
            <CardHeader title="รายรับ vs รายจ่าย 6 เดือนล่าสุด" description="ก.ค. 69 – ธ.ค. 69" />
            <IncomeExpenseBars data={bars} />
          </Card>
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="งบประมาณ" description="เดือนธันวาคม 2569" />
            <ul className="space-y-5">
              <li><BudgetProgress name="ช้อปปิ้ง" usage={budgetUsage(5200, 5000)} tileSlot={slots["c-shop"]} /></li>
              <li><BudgetProgress name="อาหาร" usage={budgetUsage(8700, 10000)} tileSlot={slots["c-food"]} /></li>
              <li><BudgetProgress name="เดินทาง" usage={budgetUsage(1250, 5000)} tileSlot={slots["c-travel"]} /></li>
            </ul>
          </Card>
          <section aria-label="รายการประจำ">
            <RecurringList items={rec} categories={cats} slots={slots} today={today} />
          </section>
        </div>
        <InsightsCard
          monthLabel="ธันวาคม 2569"
          insights={{
            topCategory: { id: "c-food", name: "อาหาร", amount: 14500, sharePercent: 49 },
            dailyAverage: { amount: 5900, days: 5, isPartialMonth: true },
            savingsRate: { percent: 19 },
            expenseChange: { direction: "up", percent: 48 },
          }}
        />
        <h2 className="mb-3 mt-10 text-xl font-semibold">จัดการหมวดหมู่</h2>
        <CategoryManager categories={cats.map((c, i) => (i === 0 ? { ...c, color: "c6", icon: "gift" } : c))} slots={{ ...slots, "c-food": 6 }} />
        <Card className="mt-6 max-w-md"><CategoryForm category={{ ...cats[0], color: "c6", icon: "gift" }} categories={cats} slots={slots} onClose={() => {}} /></Card>
        <h2 className="mb-3 mt-10 text-xl font-semibold">ฟอร์มเพิ่มแบบเร็ว</h2>
        <Card className="max-w-md"><TransactionForm categories={cats} today={today} frequentIds={["c-food", "c-travel"]} onCancel={() => {}} /></Card>
        <h2 className="mb-3 mt-10 text-xl font-semibold">หน้ารายการ</h2>
        <TransactionFilters filters={{ ...EMPTY_FILTERS, type: "expense", range: "month", categories: [cats[0].id], min: 100 }} categories={cats}>
          <div className="mb-3 flex justify-end"><ExportCsv filters={{ ...EMPTY_FILTERS, type: "expense", range: "month" }} count={7} /></div>
          <TransactionList transactions={txs} categories={cats} slots={slots} today={today} totals={{ count: 7, income: 36500, expense: 29500 }} />
        </TransactionFilters>
      </main>
      <QuickAddFab />
      <BottomNav />
    </div>
  );
}
