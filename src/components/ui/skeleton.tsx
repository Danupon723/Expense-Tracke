import { cn } from "@/lib/cn";

/** กล่องเทาจางๆ แทนเนื้อหาที่กำลังโหลด (มีแถบแสงวิ่งผ่าน; ปิดเมื่อผู้ใช้ตั้งลดการเคลื่อนไหว) */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton rounded-lg bg-sunken", className)} />;
}

export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div aria-hidden className={cn("space-y-2", className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn("h-4", i === lines - 1 ? "w-2/3" : "w-full")} />
      ))}
    </div>
  );
}

/** ครอบกลุ่ม skeleton เพื่อบอก screen reader ว่ากำลังโหลด (ตัว skeleton เองซ่อนจาก screen reader) */
export function SkeletonRegion({ label = "กำลังโหลด", children }: { label?: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
