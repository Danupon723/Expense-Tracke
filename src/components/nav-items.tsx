import type { ReactNode } from "react";

import { HomeIcon, ListIcon, RepeatIcon, TargetIcon, UserIcon } from "@/components/ui/icons";

export type NavItem = { href: string; label: string; short: string; icon: ReactNode };

/** เมนูหลัก: ใช้ร่วมกันทั้ง sidebar (เดสก์ท็อป) และ bottom navigation (มือถือ) */
export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "แดชบอร์ด", short: "แดชบอร์ด", icon: <HomeIcon className="size-5" /> },
  { href: "/transactions", label: "รายการ", short: "รายการ", icon: <ListIcon className="size-5" /> },
  { href: "/budgets", label: "งบประมาณ", short: "งบ", icon: <TargetIcon className="size-5" /> },
  { href: "/recurring", label: "รายการประจำ", short: "ประจำ", icon: <RepeatIcon className="size-5" /> },
  { href: "/account", label: "บัญชี", short: "บัญชี", icon: <UserIcon className="size-5" /> },
];

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
