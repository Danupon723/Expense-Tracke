import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

/** โครงหน้าระหว่างโหลด — ใช้ทั้งใน loading.tsx (ตอนเปลี่ยนหน้า) และ Suspense ของหน้า */
export function CategoriesSkeleton() {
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
