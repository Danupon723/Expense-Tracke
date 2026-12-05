import { Skeleton } from "@/components/ui/skeleton";

import { CategoriesSkeleton } from "./skeleton";

/** ตอนเปลี่ยนหน้ามาที่นี่: แสดงโครงหน้าทันที (หัวเรื่องจริงมาพร้อมหน้า) */
export default function Loading() {
  return (
    <>
      <Skeleton className="h-9 w-56" />
      <Skeleton className="mt-2 mb-6 h-5 w-72 max-w-full" />
      <CategoriesSkeleton />
    </>
  );
}
