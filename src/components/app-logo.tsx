import { cn } from "@/lib/cn";

/** เครื่องหมายแอป (ตรงกับ assets/icon.svg): ฿ + แถบรับ(เขียว)/จ่าย(ชาด) — สีพื้นคงที่ทุกธีมเหมือนไอคอนแอป */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 512 512" className={cn("size-9 shrink-0", className)}>
      <rect width="512" height="512" rx="112" fill="#2c3a96" />
      <g fill="none" stroke="#fff" strokeWidth="40" strokeLinecap="round" strokeLinejoin="round" transform="translate(0 -26)">
        <path d="M194 136H249a60 60 0 0 1 0 120H194" />
        <path d="M194 256H259a60 60 0 0 1 0 120H194" />
        <path d="M194 96V416" />
      </g>
      <rect x="150" y="408" width="104" height="26" rx="13" fill="#5fdc9c" />
      <rect x="262" y="408" width="104" height="26" rx="13" fill="#ff8a52" />
    </svg>
  );
}

/** โลโก้ + ชื่อแอป */
export function Logo({ className, showName = true }: { className?: string; showName?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      {showName && <span className="text-lg font-semibold tracking-tight text-ink">Expense Tracker</span>}
    </span>
  );
}
