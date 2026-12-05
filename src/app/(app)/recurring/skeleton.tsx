import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

/** โครงหน้าระหว่างโหลด — ใช้ทั้งใน loading.tsx (ตอนเปลี่ยนหน้า) และ Suspense ของหน้า */
export function RecurringSkeleton() {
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
