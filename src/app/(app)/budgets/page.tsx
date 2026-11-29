import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { requireUser } from "@/lib/auth";
import { buildBudgetRows, WARNING_PERCENT } from "@/lib/budget";
import { fetchBudgets, fetchMonthExpenses } from "@/lib/budget-data";
import { currentYearMonth, formatThaiMonth } from "@/lib/dashboard";
import { createClient } from "@/lib/supabase/server";

import { BudgetEditor } from "./budget-editor";

export const metadata: Metadata = {
  title: "งบประมาณ",
  description: "ตั้งงบประมาณรายเดือนแยกตามหมวดหมู่รายจ่าย",
};

export default function BudgetsPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold text-zinc-900">งบประมาณรายเดือน</h1>
      <p className="mt-1 text-sm text-zinc-500">
        ตั้งงบต่อเดือนให้แต่ละหมวดรายจ่าย — ระบบจะเตือนเมื่อใช้ถึง {WARNING_PERCENT}% และเมื่อเกินงบ
      </p>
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
    supabase.from("categories").select("id, name, type").eq("type", "expense").order("name"),
    fetchBudgets(supabase),
    fetchMonthExpenses(supabase, month).catch((error) => {
      console.error("[budgets:expenses]", error?.code, error?.message);
      return null;
    }),
  ]);

  if (!budgetsRes.ok && budgetsRes.reason === "missing") {
    return (
      <p role="alert" className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">
        ระบบงบประมาณยังไม่พร้อมใช้งาน (ฐานข้อมูลยังไม่มีตารางงบประมาณ) กรุณาแจ้งผู้ดูแลระบบ
      </p>
    );
  }
  if (categoriesRes.error || !budgetsRes.ok || !expenses) {
    if (categoriesRes.error) console.error("[budgets:categories]", categoriesRes.error.code, categoriesRes.error.message);
    return (
      <p role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700">
        โหลดข้อมูลไม่สำเร็จ กรุณารีเฟรชหน้านี้อีกครั้ง
      </p>
    );
  }

  const categories = categoriesRes.data;
  if (categories.length === 0) {
    return (
      <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
        <p className="text-lg font-medium text-zinc-700">ยังไม่มีหมวดหมู่รายจ่าย</p>
      </div>
    );
  }

  const rows = new Map(buildBudgetRows(budgetsRes.budgets, expenses, categories).map((r) => [r.categoryId, r]));

  return (
    <>
      <p className="mt-6 text-sm text-zinc-600">
        การใช้งบของเดือน{formatThaiMonth(month)} · ดูเดือนอื่นได้ที่{" "}
        <Link href="/dashboard" className="font-medium text-emerald-700 hover:underline">
          แดชบอร์ด
        </Link>
      </p>
      <ul className="mt-3 grid gap-3 md:grid-cols-2">
        {categories.map((c) => {
          const row = rows.get(c.id);
          return (
            <BudgetEditor
              key={c.id}
              categoryId={c.id}
              name={c.name}
              budget={row ? { id: row.id, amount: row.budget } : null}
              usage={row ?? null}
            />
          );
        })}
      </ul>
    </>
  );
}

function BudgetsSkeleton() {
  return (
    <div className="mt-6 grid gap-3 md:grid-cols-2" aria-busy="true" aria-label="กำลังโหลดงบประมาณ">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-40 animate-pulse rounded-2xl border border-zinc-200 bg-white" />
      ))}
      <span className="sr-only">กำลังโหลด...</span>
    </div>
  );
}
