"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Logo } from "@/components/app-logo";
import { InstallAppButton } from "@/components/install-app-button";
import { isActive, NAV_ITEMS } from "@/components/nav-items";
import { TagIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

/** Sidebar เดสก์ท็อป (จอ ≥ lg) — มือถือใช้ BottomNav แทน */
export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="safe-top fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface lg:flex">
      <div className="flex h-16 items-center px-5">
        <Link href="/dashboard" aria-label="Expense Tracker — ไปหน้าแดชบอร์ด" className="rounded-lg">
          <Logo />
        </Link>
      </div>
      <nav aria-label="เมนูหลัก" className="flex-1 overflow-y-auto px-3 py-2">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium transition-colors",
                    active ? "bg-brand-50 text-brand-800" : "text-ink-soft hover:bg-sunken hover:text-ink",
                  )}
                >
                  {/* แถบด้านซ้าย = บอกหน้าปัจจุบันอีกทาง (นอกจากสีพื้น) */}
                  <span
                    aria-hidden
                    className={cn("absolute inset-y-2 left-0 w-1 rounded-r-full bg-brand-700 transition-opacity", active ? "opacity-100" : "opacity-0")}
                  />
                  {item.icon}
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="space-y-2 border-t border-line p-3">
        <Link
          href="/categories"
          aria-current={isActive(pathname, "/categories") ? "page" : undefined}
          className={cn(
            "press flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium",
            isActive(pathname, "/categories") ? "bg-brand-50 text-brand-800" : "text-ink-soft hover:bg-sunken hover:text-ink",
          )}
        >
          <TagIcon className="size-5" />
          จัดการหมวดหมู่
        </Link>
        <InstallAppButton fullWidth />
      </div>
    </aside>
  );
}
