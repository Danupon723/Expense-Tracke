import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

/** โครงหน้าระหว่างโหลด — ใช้ทั้งใน loading.tsx (ตอนเปลี่ยนหน้า) และ Suspense ของหน้า */
export function BudgetsSkeleton() {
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
