import type { Metadata } from "next";
import { Suspense } from "react";

import { requireUser } from "@/lib/auth";
import { todayInBangkok } from "@/lib/format";
import { generateDueRecurring } from "@/lib/recurring-data";
import { createClient } from "@/lib/supabase/server";
import type { Category, Transaction } from "@/types/database";

import { ExportCsv } from "./export-csv";
import { TransactionForm } from "./transaction-form";
import { TransactionList } from "./transaction-list";

export const metadata: Metadata = {
  title: "รายการรับจ่าย",
  description: "เพิ่ม แก้ไข และลบรายการรายรับรายจ่าย",
};

/** จำนวนรายการล่าสุดที่แสดง (ยังไม่มี pagination) */
const LIMIT = 200;

export default function TransactionsPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold text-zinc-900">รายการรับจ่าย</h1>
      <Suspense fallback={<TransactionsSkeleton />}>
        <TransactionsContent />
      </Suspense>
    </>
  );
}

async function TransactionsContent() {
  await requireUser(); // verify JWT ก่อนอ่านข้อมูล (RLS กรองแถวอีกชั้น)
  await generateDueRecurring(); // สร้างรายการประจำที่ถึงกำหนด — ล้มเหลวก็แค่ log ไม่บล็อกหน้า
  const supabase = await createClient();

  const [categoriesRes, transactionsRes] = await Promise.all([
    supabase.from("categories").select("id, name, type").order("name"),
    supabase
      .from("transactions")
      .select("id, type, amount, category_id, note, occurred_on, created_at, recurring_id")
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(LIMIT),
  ]);

  const error = categoriesRes.error ?? transactionsRes.error;
  if (error) {
    console.error("[transactions:list]", error.code, error.message);
    return (
      <p role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700">
        โหลดข้อมูลไม่สำเร็จ กรุณารีเฟรชหน้านี้อีกครั้ง
      </p>
    );
  }

  const categories = (categoriesRes.data ?? []) as Category[];
  const transactions = (transactionsRes.data ?? []).map((t) => ({
    ...t,
    amount: Number(t.amount), // numeric อาจมาเป็น string
  })) as Transaction[];
  const today = todayInBangkok();

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[360px_1fr] lg:items-start">
      <section aria-labelledby="add-heading" className="rounded-2xl border border-zinc-200 bg-white p-5 lg:sticky lg:top-6">
        <h2 id="add-heading" className="mb-4 font-semibold text-zinc-900">เพิ่มรายการ</h2>
        <TransactionForm categories={categories} today={today} />
      </section>

      <section aria-labelledby="list-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="list-heading" className="font-semibold text-zinc-900">
            รายการล่าสุด{" "}
            {transactions.length > 0 && (
              <span className="text-sm font-normal text-zinc-500">({transactions.length} รายการ)</span>
            )}
          </h2>
          <ExportCsv currentMonth={today.slice(0, 7)} />
        </div>
        <TransactionList transactions={transactions} categories={categories} today={today} />
        {transactions.length === LIMIT && (
          <p className="mt-3 text-center text-sm text-zinc-500">แสดง {LIMIT} รายการล่าสุด</p>
        )}
      </section>
    </div>
  );
}

function TransactionsSkeleton() {
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[360px_1fr]" aria-busy="true" aria-label="กำลังโหลดรายการ">
      <div className="h-96 animate-pulse rounded-2xl border border-zinc-200 bg-white" />
      <div className="space-y-2">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-xl border border-zinc-200 bg-white" />
        ))}
      </div>
      <span className="sr-only">กำลังโหลด...</span>
    </div>
  );
}
