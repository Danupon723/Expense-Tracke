"use client";

import { Button } from "@/components/ui/button";
import { PlusIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

import { openQuickAdd } from "./events";

/** ปุ่มหลัก "เพิ่มรายการ" (เดสก์ท็อป: แสดงคีย์ลัด N) — เปิดฟอร์มเพิ่มแบบเร็ว */
export function QuickAddButton({
  className,
  showShortcut = false,
  variant,
}: {
  className?: string;
  showShortcut?: boolean;
  variant?: "primary" | "secondary";
}) {
  return (
    <Button onClick={openQuickAdd} aria-haspopup="dialog" aria-keyshortcuts={showShortcut ? "N" : undefined} variant={variant} className={className}>
      <PlusIcon /> เพิ่มรายการ
      {showShortcut && (
        <kbd aria-hidden className="ml-1 hidden rounded border border-current/40 px-1.5 font-sans text-xs font-medium sm:inline">
          N
        </kbd>
      )}
    </Button>
  );
}

/** ปุ่มลอยมุมขวาล่าง (มือถือ/แท็บเล็ต) เหนือแถบเมนูล่าง เว้น safe area */
export function QuickAddFab() {
  return (
    <button
      type="button"
      onClick={openQuickAdd}
      aria-haspopup="dialog"
      className={cn(
        // bottom = ความสูงแถบเมนูล่าง (4rem + เส้นขอบ 1px + safe area) + 16px — อยู่เหนือแถบเมนูเสมอ
        "fab fixed z-30 inline-flex size-14 items-center justify-center rounded-full bg-brand-700 text-white shadow-pop hover:bg-brand-800 lg:hidden",
        "bottom-[calc(4rem+1px+1rem+env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))]",
      )}
    >
      <PlusIcon className="size-7" />
      <span className="sr-only">เพิ่มรายการ</span>
    </button>
  );
}
