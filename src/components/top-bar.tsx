import Link from "next/link";
import { Suspense } from "react";

import { LogoMark } from "@/components/app-logo";
import { QuickAddButton } from "@/components/quick-add/quick-add-trigger";
import { PrivacyToggle } from "@/components/privacy-toggle";
import { ThemeButton } from "@/components/theme-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Skeleton } from "@/components/ui/skeleton";
import { UserMenu } from "@/components/user-menu";
import { requireUser } from "@/lib/auth";

// อ่าน cookie ตอน runtime จึงต้องอยู่ใน <Suspense> (requireUser ถูก cache ต่อ request)
async function UserMenuLoader() {
  const user = await requireUser();
  return <UserMenu email={user.email ?? "บัญชีของฉัน"} />;
}

/** แถบบน: (มือถือ) โลโก้ · สลับธีม · ซ่อนยอดเงิน · เมนูผู้ใช้ — ติดบนสุดเวลาเลื่อน และเว้นแถบสถานะ/รอยบากของ iPhone */
export function TopBar() {
  return (
    <header className="safe-top sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-gutter">
        <Link href="/dashboard" aria-label="Expense Tracker — ไปหน้าแดชบอร์ด" className="rounded-lg lg:hidden">
          <LogoMark />
        </Link>
        <QuickAddButton showShortcut className="max-lg:hidden" />

        <div className="flex shrink-0 items-center gap-2">
          {/* มือถือ: ปุ่มสลับธีม + อวาตาร์ (ซ่อนยอดเงิน/ติดตั้งแอปอยู่ในเมนูอวาตาร์) · จอ lg ขึ้นไป: กลุ่มปุ่มธีม + ซ่อนยอดเงิน */}
          <ThemeButton className="lg:hidden" />
          <div className="hidden lg:block">
            <ThemeToggle compact />
          </div>
          <PrivacyToggle className="max-lg:hidden" />
          <Suspense fallback={<Skeleton className="size-10 rounded-xl sm:h-10 sm:w-48" />}>
            <UserMenuLoader />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
