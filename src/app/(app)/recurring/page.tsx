import type { Metadata } from "next";
import { Suspense } from "react";

import { Card, CardHeader } from "@/components/ui/card";
import { LoadError } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { categorySlots } from "@/lib/dashboard";
import { todayInBangkok } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Category, Recurring } from "@/types/database";

import { AddRecurringButton } from "./add-recurring-button";
import { RecurringForm } from "./recurring-form";
import { RecurringList } from "./recurring-list";

export const metadata: Metadata = {
  title: "รายการประจำ",
  description: "ตั้งรายรับรายจ่ายที่เกิดทุกเดือน ให้ระบบบันทึกอัตโนมัติเมื่อถึงกำหนด",
};

export default function RecurringPage() {
  return (
    <Suspense fallback={<RecurringSkeleton />}>
      <RecurringContent />
    </Suspense>
  );
}

async function RecurringContent() {
  await requireUser(); // verify JWT — query ด้านล่างใช้ session ของผู้ใช้ (RLS)
  const supabase = await createClient();

  const [categoriesRes, recurringRes] = await Promise.all([
    supabase.from("categories").select("id, name, type, color, icon").order("name"),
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
      <>
        <PageHeader title="รายการประจำ" />
        <LoadError what="รายการประจำ" />
      </>
    );
  }

  const categories = (categoriesRes.data ?? []) as Category[];
  const items = (recurringRes.data ?? []).map((r) => ({ ...r, amount: Number(r.amount) })) as Recurring[];
  const today = todayInBangkok();
  const slots = Object.fromEntries(categorySlots(categories));

  return (
    <>
      <PageHeader
        title="รายการประจำ"
        description="รายการที่เกิดทุกเดือน เช่น เงินเดือน ค่าเช่า — ระบบบันทึกลงรายการรับจ่ายให้เมื่อถึงกำหนด (ตรวจทุกครั้งที่เปิดหน้าแดชบอร์ดหรือหน้ารายการ)"
        actions={
          <div className="lg:hidden">
            <AddRecurringButton categories={categories} today={today} />
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[400px_1fr] lg:items-start">
        <Card as="section" aria-labelledby="add-recurring-heading" className="hidden lg:sticky lg:top-24 lg:block">
          <CardHeader title={<span id="add-recurring-heading">เพิ่มรายการประจำ</span>} />
          <RecurringForm categories={categories} today={today} />
        </Card>

        <section aria-label="รายการประจำของคุณ" className="min-w-0">
          <RecurringList items={items} categories={categories} slots={slots} today={today} />
        </section>
      </div>
    </>
  );
}

function RecurringSkeleton() {
  return (
    <SkeletonRegion label="กำลังโหลดรายการประจำ">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-2 h-5 w-80 max-w-full" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[400px_1fr]">
        <Skeleton className="hidden h-[28rem] rounded-2xl lg:block" />
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-44 rounded-2xl" />
          ))}
        </div>
      </div>
    </SkeletonRegion>
  );
}
