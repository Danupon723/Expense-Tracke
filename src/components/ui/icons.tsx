import type { SVGProps } from "react";

// ไอคอนเส้นขนาดเล็กสำหรับสถานะ — ใช้คู่กับข้อความเสมอ (aria-hidden) เพื่อไม่ให้สีเป็นตัวสื่อเพียงอย่างเดียว
function Svg({ className, ...props }: SVGProps<SVGSVGElement>) {
  // className ที่ส่งมาต่อท้ายได้; ถ้าระบุขนาด (size-*) เองจะไม่ใส่ size-4 ซ้ำ
  const sized = className?.split(" ").some((c) => c.startsWith("size-"));
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${sized ? "" : "size-4"} ${className ?? ""}`.trim()}
      {...props}
    />
  );
}

export const IncomeIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M12 19V5m0 0-6 6m6-6 6 6" />
  </Svg>
);
export const ExpenseIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M12 5v14m0 0 6-6m-6 6-6-6" />
  </Svg>
);
export const CheckIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Svg>
);
export const WarningIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M12 4 2.8 20h18.4L12 4Zm0 6v4.5m0 3h.01" />
  </Svg>
);
export const ErrorIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m9 9 6 6m0-6-6 6" />
  </Svg>
);
export const InfoIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5m0-8h.01" />
  </Svg>
);
export const CloseIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Svg>
);
export const ChevronDownIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="m6 9 6 6 6-6" />
  </Svg>
);
export const WalletIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3M4 7.5V17a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1H6.5A2.5 2.5 0 0 1 4 7.5ZM16 13.5h.01" />
  </Svg>
);
export const SunIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2} {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Svg>
);
export const MoonIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2} {...p}>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
  </Svg>
);
export const MonitorIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2} {...p}>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M8 20h8m-4-4v4" />
  </Svg>
);

export const EyeIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2} {...p}>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
  </Svg>
);
export const EyeOffIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2} {...p}>
    <path d="M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A16.6 16.6 0 0 0 2 12s3.6 7 10 7a9.8 9.8 0 0 0 4.4-1M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18" />
  </Svg>
);
export const HomeIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2} {...p}>
    <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1v-8Z" />
  </Svg>
);
export const ListIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2} {...p}>
    <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
  </Svg>
);
export const TargetIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2} {...p}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1" />
  </Svg>
);
export const RepeatIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2} {...p}>
    <path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3" />
  </Svg>
);
export const UserIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2} {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </Svg>
);
export const LogoutIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2} {...p}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
  </Svg>
);
export const PlusIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);
export const ArrowUpIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2.5} {...p}>
    <path d="M12 19V5m0 0-6 6m6-6 6 6" />
  </Svg>
);
export const ArrowDownIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2.5} {...p}>
    <path d="M12 5v14m0 0 6-6m-6 6-6-6" />
  </Svg>
);
export const MinusIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2.5} {...p}>
    <path d="M5 12h14" />
  </Svg>
);
export const PauseIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2} {...p}>
    <path d="M8 5v14M16 5v14" />
  </Svg>
);
export const CalendarIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2} {...p}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4m8-4v4" />
  </Svg>
);
export const DownloadIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2} {...p}>
    <path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14" />
  </Svg>
);
export const WifiOffIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2} {...p}>
    <path d="M2 8.8A15 15 0 0 1 8 5.5M22 8.8a15 15 0 0 0-8.5-3.3M5 12.9a10 10 0 0 1 3.4-2.2M19 12.9a10 10 0 0 0-3.4-2.2M8.5 16.4a5 5 0 0 1 7 0M12 20h.01M3 3l18 18" />
  </Svg>
);
export const ChevronLeftIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2.25} {...p}>
    <path d="m15 6-6 6 6 6" />
  </Svg>
);
export const ChevronRightIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2.25} {...p}>
    <path d="m9 6 6 6-6 6" />
  </Svg>
);
export const TagIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg strokeWidth={2} {...p}>
    <path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9Zm4-5h.01" />
  </Svg>
);

export const FilterIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M4 6h16M7 12h10M10 18h4" />
  </Svg>
);
export const SearchIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m20 20-4.2-4.2" />
  </Svg>
);
