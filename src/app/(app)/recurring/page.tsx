import type { Metadata } from "next";
import { Suspense } from "react";

import { requireUser } from "@/lib/auth";
import { todayInBangkok } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Category, Recurring } from "@/types/database";

import { RecurringForm } from "./recurring-form";
import { RecurringList } from "./recurring-list";

export const metadata: Metadata = {
  title: "รายการประจำ",
  description: "ตั้งรายรับรายจ่ายที่เกิดทุกเดือน ให้ระบบบันทึกอัตโนมัติเมื่อถึงกำหนด",
};

export default function RecurringPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold text-zinc-900">รายการประจำ</h1>
      <p className="mt-1 text-sm text-zinc-500">
        รายการที่เกิดทุกเดือน เช่น เงินเดือน ค่าเช่า — ระบบจะบันทึกลงรายการรับจ่ายให้เมื่อถึงกำหนด
        (ตรวจทุกครั้งที่เปิดหน้าแดชบอร์ดหรือหน้ารายการ)
      </p>
      <Suspense fallback={<RecurringSkeleton />}>
        <RecurringContent />
      </Suspense>
    </>
  );
}

async function RecurringContent() {
  await requireUser(); // verify JWT — query ด้านล่างใช้ session ของผู้ใช้ (RLS)
  const supabase = await createClient();

  const [categoriesRes, recurringRes] = await Promise.all([
    supabase.from("categories").select("id, name, type").order("name"),
    supabase
      .from("recurring_transactions")
      .select("id, type, amount, category_id, note, day_of_month, start_date, end_date, is_active, last_generated_on")
      .order("is_active", { ascending: false })
      .order("day_of_month")
      .order("created_at"),
  ]);

  const error = categoriesRes.error ?? recurringRes.error;
  if (error) {
    console.error("[recurring:list]", error.code, error.message);
    return (
      <p role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700">
        โหลดข้อมูลไม่สำเร็จ กรุณารีเฟรชหน้านี้อีกครั้ง
      </p>
    );
  }

  const categories = (categoriesRes.data ?? []) as Category[];
  const items = (recurringRes.data ?? []).map((r) => ({ ...r, amount: Number(r.amount) })) as Recurring[];
  const today = todayInBangkok();

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[400px_1fr] lg:items-start">
      <section aria-labelledby="add-recurring-heading" className="rounded-2xl border border-zinc-200 bg-white p-5 lg:sticky lg:top-6">
        <h2 id="add-recurring-heading" className="mb-4 font-semibold text-zinc-900">
          เพิ่มรายการประจำ
        </h2>
        <RecurringForm categories={categories} today={today} />
      </section>

      <section aria-labelledby="recurring-list-heading">
        <h2 id="recurring-list-heading" className="mb-3 font-semibold text-zinc-900">
          รายการประจำของคุณ{" "}
          {items.length > 0 && <span className="text-sm font-normal text-zinc-500">({items.length} รายการ)</span>}
        </h2>
        <RecurringList items={items} categories={categories} today={today} />
      </section>
    </div>
  );
}

function RecurringSkeleton() {
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[400px_1fr]" aria-busy="true" aria-label="กำลังโหลดรายการประจำ">
      <div className="h-[28rem] animate-pulse rounded-2xl border border-zinc-200 bg-white" />
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 animate-pulse rounded-2xl border border-zinc-200 bg-white" />
        ))}
      </div>
      <span className="sr-only">กำลังโหลด...</span>
    </div>
  );
}
