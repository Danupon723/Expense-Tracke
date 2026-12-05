import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadError } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { categorySlots } from "@/lib/dashboard";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/types/database";

import { CategoryManager } from "./category-manager";

export const metadata: Metadata = {
  title: "จัดการหมวดหมู่",
  description: "เพิ่ม แก้ไข เลือกสีและไอคอน หรือลบหมวดหมู่รายรับรายจ่าย",
};

export default function CategoriesPage() {
  return (
    <>
      <PageHeader title="จัดการหมวดหมู่" description="ตั้งชื่อ เลือกสีและไอคอนของหมวดหมู่ — สีและไอคอนที่เลือกจะแสดงในรายการ กราฟ และงบประมาณทั้งแอป" />
      <Suspense fallback={<CategoriesSkeleton />}>
        <CategoriesContent />
      </Suspense>
    </>
  );
}

async function CategoriesContent() {
  await requireUser(); // verify JWT — query ใช้ session ของผู้ใช้ (RLS กรองแถว)
  const supabase = await createClient();
  const { data, error } = await supabase.from("categories").select("id, name, type, color, icon").order("name");
  if (error) {
    console.error("[categories:list]", error.code, error.message);
    return <LoadError what="หมวดหมู่" />;
  }
  const categories = (data ?? []) as Category[];
  // Map ส่งข้ามไป Client Component ไม่ได้ → แปลงเป็น object
  const slots = Object.fromEntries(categorySlots(categories));
  return <CategoryManager categories={categories} slots={slots} />;
}

function CategoriesSkeleton() {
  return (
    <SkeletonRegion label="กำลังโหลดหมวดหมู่">
      <Skeleton className="h-11 w-44" />
      <div className="mt-6 space-y-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
    </SkeletonRegion>
  );
}
