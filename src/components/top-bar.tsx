import Link from "next/link";
import { Suspense } from "react";

import { LogoMark } from "@/components/app-logo";
import { InstallAppButton } from "@/components/install-app-button";
import { QuickAddButton } from "@/components/quick-add/quick-add-trigger";
import { PrivacyToggle } from "@/components/privacy-toggle";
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
        <QuickAddButton showShortcut className="hidden lg:inline-flex" />

        <div className="flex min-w-0 items-center gap-2">
          <div className="lg:hidden">
            <InstallAppButton iconOnly />
          </div>
          <ThemeToggle compact />
          <PrivacyToggle />
          <Suspense fallback={<Skeleton className="h-10 w-12 rounded-xl sm:w-48" />}>
            <UserMenuLoader />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
