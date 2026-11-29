import Link from "next/link";
import { Suspense } from "react";

import { InstallAppButton } from "@/components/install-app-button";
import { LogoutButton } from "@/components/logout-button";
import { MobileMenu } from "@/components/mobile-menu";
import { NavLinks } from "@/components/nav-links";
import { ThemeToggle } from "@/components/theme-toggle";
import { requireUser } from "@/lib/auth";

// อ่าน cookie ตอน runtime จึงต้องอยู่ใน <Suspense> (requireUser ถูก cache ต่อ request)
async function UserEmail({ className = "" }: { className?: string }) {
  const user = await requireUser();
  return (
    <p className={`min-w-0 truncate text-sm text-zinc-600 ${className}`} title={user.email ?? undefined}>
      <span className="sr-only">เข้าสู่ระบบเป็น </span>
      {user.email}
    </p>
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
