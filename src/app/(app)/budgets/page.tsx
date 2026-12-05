import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadError, Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { buildBudgetRows, WARNING_PERCENT } from "@/lib/budget";
import { fetchBudgets, fetchMonthExpenses } from "@/lib/budget-data";
import { categorySlots, currentYearMonth, formatThaiMonth } from "@/lib/dashboard";
import { createClient } from "@/lib/supabase/server";

import { BudgetEditor } from "./budget-editor";

export const metadata: Metadata = {
  title: "งบประมาณ",
  description: "ตั้งงบประมาณรายเดือนแยกตามหมวดหมู่รายจ่าย",
};

export default function BudgetsPage() {
  return (
    <>
      <PageHeader
        title="งบประมาณรายเดือน"
        description={`ตั้งงบต่อเดือนให้แต่ละหมวดรายจ่าย — ระบบจะเตือนเมื่อใช้ถึง ${WARNING_PERCENT}% และเมื่อเกินงบ`}
      />
      <Suspense fallback={<BudgetsSkeleton />}>
        <BudgetsContent />
      </Suspense>
    </>
  );
}

async function BudgetsContent() {
  await requireUser(); // verify JWT — query ด้านล่างใช้ session ของผู้ใช้ (RLS)
  const supabase = await createClient();
  const month = currentYearMonth();

  const [categoriesRes, budgetsRes, expenses] = await Promise.all([
    supabase.from("categories").select("id, name, type, color, icon").eq("type", "expense").order("name"),
    fetchBudgets(supabase),
    fetchMonthExpenses(supabase, month).catch((error) => {
      console.error("[budgets:expenses]", error?.code, error?.message);
      return null;
    }),
  ]);

  if (!budgetsRes.ok && budgetsRes.reason === "missing") {
    return (
      <Notice tone="warning" title="ระบบงบประมาณยังไม่พร้อมใช้งาน">
        ฐานข้อมูลยังไม่มีตารางงบประมาณ — กรุณาแจ้งผู้ดูแลระบบให้รัน migration ของงบประมาณ
      </Notice>
    );
  }
  if (categoriesRes.error || !budgetsRes.ok || !expenses) {
    if (categoriesRes.error) console.error("[budgets:categories]", categoriesRes.error.code, categoriesRes.error.message);
    return <LoadError what="งบประมาณ" />;
  }

  const categories = categoriesRes.data;
  if (categories.length === 0) {
    return (
      <EmptyState
        title="ยังไม่มีหมวดหมู่รายจ่าย"
        description="งบประมาณตั้งต่อหมวดรายจ่าย — เมื่อมีหมวดหมู่แล้วจะตั้งงบได้ที่นี่"
        action={
          <Link href="/transactions" className={buttonClass({ variant: "secondary" })}>
            ไปหน้ารายการ
          </Link>
        }
      />
    );
  }

  const slotOf = categorySlots(categories.map((c) => ({ ...c, type: "expense" as const })));
  const rows = new Map(buildBudgetRows(budgetsRes.budgets, expenses, categories).map((r) => [r.categoryId, r]));

  return (
    <>
      <p className="mb-3 text-sm text-ink-soft">
        การใช้งบของเดือน{formatThaiMonth(month)} · ดูเดือนอื่นได้ที่{" "}
        <Link href="/dashboard" className="font-medium text-brand-700 hover:underline">
          แดชบอร์ด
        </Link>
      </p>
      <ul className="grid gap-3 md:grid-cols-2">
        {categories.map((c, i) => {
          const row = rows.get(c.id);
          return (
            <BudgetEditor
              key={c.id}
              index={i}
              categoryId={c.id}
              name={c.name}
              budget={row ? { id: row.id, amount: row.budget } : null}
              usage={row ?? null}
              slot={slotOf.get(c.id) ?? null}
              icon={c.icon ?? null}
            />
          );
        })}
      </ul>
    </>
  );
}

function BudgetsSkeleton() {
  return (
    <SkeletonRegion label="กำลังโหลดงบประมาณ">
      <div className="grid gap-3 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-44 rounded-2xl" />
        ))}
      </div>
    </SkeletonRegion>
  );
}
