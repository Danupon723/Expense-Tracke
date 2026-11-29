import Link from "next/link";
import { Suspense } from "react";

import { InstallAppButton } from "@/components/install-app-button";
import { LogoutButton } from "@/components/logout-button";
import { MobileMenu } from "@/components/mobile-menu";
import { NavLinks } from "@/components/nav-links";
import { ThemeToggle } from "@/components/theme-toggle";
import { requireUser } from "@/lib/auth";

// อ่าน cookie ตอน runtime จึงต้องอยู่ใน <Suspense> (requireUser ถูก cache ต่อ request)
// อีเมลเป็นลิงก์ไปหน้า "บัญชีของฉัน" (/account)
async function UserEmail({ className = "" }: { className?: string }) {
  const user = await requireUser();
  return (
    <Link
      href="/account"
      title={user.email ? `บัญชีของฉัน (${user.email})` : "บัญชีของฉัน"}
      className={`inline-flex min-h-9 min-w-0 items-center gap-1.5 rounded-md px-2 text-sm text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-900 ${className}`}
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </svg>
      <span className="sr-only">บัญชีของฉัน: </span>
      <span className="truncate">{user.email}</span>
    </Link>
  );
}

export function AppHeader() {
  return (
    <header className="safe-top relative border-b border-zinc-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        {/* ซ้าย: ชื่อแอป + เมนู */}
        <div className="flex min-w-0 items-center gap-6">
          <Link href="/dashboard" className="shrink-0 text-lg font-semibold text-emerald-700">
            Expense Tracker
          </Link>
          <div className="hidden lg:block">
            <NavLinks />
          </div>
        </div>

        {/* ขวา: ปุ่มติดตั้งแอป (ทุกขนาดจอ, แสดงเมื่อติดตั้งได้) + อีเมล/ออกจากระบบ หรือเมนูมือถือ */}
        <div className="flex min-w-0 items-center gap-2 lg:gap-3">
          <InstallAppButton />

          {/* จอ ≥ lg: ธีม (ไอคอน) + อีเมล + ออกจากระบบ */}
          <div className="hidden min-w-0 items-center gap-3 lg:flex">
            <ThemeToggle compact />
            <Suspense fallback={<span className="h-4 w-32 animate-pulse rounded bg-zinc-100" />}>
              <UserEmail className="max-w-[8rem] xl:max-w-[16rem]" />
            </Suspense>
            <LogoutButton />
          </div>

          {/* มือถือ: ปุ่มเมนู → แผงเมนู + ธีม + อีเมล + ออกจากระบบ */}
          <MobileMenu>
            <NavLinks vertical />
            <div className="mt-3 border-t border-zinc-100 pt-3">
              <ThemeToggle />
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-zinc-100 pt-3">
              <Suspense fallback={<span className="h-4 w-32 animate-pulse rounded bg-zinc-100" />}>
                <UserEmail />
              </Suspense>
              <LogoutButton />
            </div>
          </MobileMenu>
        </div>
      </div>
    </header>
  );
}
