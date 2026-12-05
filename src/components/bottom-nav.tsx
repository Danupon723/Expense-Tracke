"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { isActive, NAV_ITEMS } from "@/components/nav-items";
import { cn } from "@/lib/cn";

/** แถบเมนูล่างสำหรับมือถือ (จอ < lg) — รองรับ safe area ของ iPhone (แถบ home / รอยบากด้านข้างตอนแนวนอน) */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="เมนูหลัก"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] backdrop-blur lg:hidden"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                aria-label={item.label}
                className={cn(
                  "relative flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-xs font-medium transition-colors",
                  active ? "text-brand-800" : "text-ink-soft hover:text-ink",
                )}
              >
                {/* แถบด้านบน + พื้นไอคอน = บอกหน้าปัจจุบัน (ไม่ใช้สีอย่างเดียว) */}
                <span
                  aria-hidden
                  className={cn("absolute inset-x-4 top-0 h-0.5 rounded-b-full bg-brand-700 transition-opacity", active ? "opacity-100" : "opacity-0")}
                />
                <span className={cn("flex h-7 w-12 items-center justify-center rounded-full transition-colors", active && "bg-brand-100")}>
                  {item.icon}
                </span>
                <span aria-hidden>{item.short}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
