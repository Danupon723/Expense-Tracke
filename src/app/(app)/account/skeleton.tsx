import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

/** โครงหน้าระหว่างโหลด — ใช้ทั้งใน loading.tsx (ตอนเปลี่ยนหน้า) และ Suspense ของหน้า */
export function AccountSkeleton() {
  return (
    <SkeletonRegion label="กำลังโหลดบัญชี">
      <div className="grid max-w-3xl gap-6">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-40 rounded-2xl" />
        ))}
      </div>
    </SkeletonRegion>
  );
}
