import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

/** โครงหน้าระหว่างโหลด — ใช้ทั้งใน loading.tsx (ตอนเปลี่ยนหน้า) และ Suspense ของหน้า */
export function TransactionsSkeleton() {
  return (
    <SkeletonRegion label="กำลังโหลดรายการ">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="mt-2 h-5 w-72" />
      <Skeleton className="mt-6 h-11 rounded-xl" />
      <div className="mt-4 space-y-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
    </SkeletonRegion>
  );
}
