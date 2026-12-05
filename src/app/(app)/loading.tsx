import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";

/** แสดงระหว่างเปลี่ยนหน้าภายในแอป (ก่อน skeleton เฉพาะของแต่ละหน้าจะมา) */
export default function Loading() {
  return (
    <SkeletonRegion label="กำลังโหลดหน้า">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="mt-2 h-5 w-72 max-w-full" />
      <div className="mt-6 space-y-3">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
    </SkeletonRegion>
  );
}
