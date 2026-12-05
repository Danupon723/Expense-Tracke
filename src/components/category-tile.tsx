import type { ReactNode, SVGProps } from "react";

import {
  HomeIcon,
  IncomeIcon,
  RepeatIcon,
  TagIcon,
  WalletIcon,
} from "@/components/ui/icons";
import { categoryCssColor, resolveIconKey, type CategoryIconKey } from "@/lib/category-style";
import { cn } from "@/lib/cn";

function Glyph({ children, ...p }: SVGProps<SVGSVGElement>) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-5" {...p}>
      {children}
    </svg>
  );
}

const ICONS: Record<CategoryIconKey, ReactNode> = {
  food: (
    <Glyph>
      <path d="M7 3v7a2 2 0 0 0 2 2v9M11 3v7a2 2 0 0 1-2 2M5 3v7a2 2 0 0 0 2 2M17 21V3c-2.2 1.2-3 4-3 7 0 1.7.8 2.5 3 3" />
    </Glyph>
  ),
  transport: (
    <Glyph>
      <path d="M5 16V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v8M3 16h18v2a1 1 0 0 1-1 1h-1.5a1 1 0 0 1-1-1v-1M5.5 17v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2M7 12h10M8 15h.01M16 15h.01" />
    </Glyph>
  ),
  home: <HomeIcon className="size-5" />,
  shopping: (
    <Glyph>
      <path d="M6 7h12l1 13H5L6 7Zm3 0V6a3 3 0 0 1 6 0v1" />
    </Glyph>
  ),
  health: (
    <Glyph>
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.4A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
    </Glyph>
  ),
  salary: <WalletIcon className="size-5" />,
  extra: <IncomeIcon className="size-5" />,
  bill: (
    <Glyph>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3 5h6M9 12h6" />
    </Glyph>
  ),
  fun: (
    <Glyph>
      <path d="M12 3l2.5 5.5L20 9.3l-4 4 1 5.7-5-2.8L7 19l1-5.7-4-4 5.5-.8L12 3Z" />
    </Glyph>
  ),
  education: (
    <Glyph>
      <path d="M3 8l9-4 9 4-9 4-9-4Zm4 3v5c0 1.2 2.2 2.5 5 2.5s5-1.3 5-2.5v-5" />
    </Glyph>
  ),
  gift: (
    <Glyph>
      <path d="M4 10h16v10H4V10Zm-1-3h18v3H3V7Zm9 0v13M12 7c-2 0-4-.5-4-2.2S9.8 3 12 7Zm0 0c2 0 4-.5 4-2.2S14.2 3 12 7Z" />
    </Glyph>
  ),
  default: <TagIcon className="size-5" />,
};

/**
 * ไอคอนหมวดหมู่บนกระเบื้องสีอ่อนของหมวด (สีเดียวกับกราฟวงกลม)
 * ตัวไอคอนใช้สีตัวอักษรหลักเสมอ (contrast ผ่าน) — สีของหมวดอยู่ที่พื้นกระเบื้อง; ชื่อหมวดต้องแสดงคู่เสมอ
 */
export function CategoryTile({
  name,
  type,
  slot,
  icon,
  recurring = false,
  className,
}: {
  name: string;
  type: "income" | "expense";
  slot?: number | null;
  /** รหัสไอคอนที่ผู้ใช้เลือก (ไม่ส่ง/null = เดาจากชื่อ) */
  icon?: string | null;
  recurring?: boolean;
  className?: string;
}) {
  const color = categoryCssColor(type, slot);
  return (
    <span
      aria-hidden
      className={cn("relative flex size-10 shrink-0 items-center justify-center rounded-xl text-ink", className)}
      style={{ backgroundColor: `color-mix(in oklab, ${color} 22%, var(--color-surface))`, boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${color} 45%, transparent)` }}
    >
      {ICONS[resolveIconKey(name, icon)]}
      {recurring && (
        <span className="absolute -bottom-1 -right-1 flex size-4 items-center justify-center rounded-full bg-surface text-info-800 ring-1 ring-line">
          <RepeatIcon className="size-2.5" />
        </span>
      )}
    </span>
  );
}



/** แสดงแค่ไอคอนตามรหัส (ใช้ในตัวเลือกไอคอนของหน้าจัดการหมวดหมู่) */
export function CategoryGlyph({ iconKey }: { iconKey: CategoryIconKey }) {
  return <>{ICONS[iconKey]}</>;
}
