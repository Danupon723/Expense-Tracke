"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/dashboard", label: "แดชบอร์ด" },
  { href: "/transactions", label: "รายการ" },
  { href: "/recurring", label: "รายการประจำ" },
  { href: "/budgets", label: "งบประมาณ" },
];

export function NavLinks({ vertical = false }: { vertical?: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="เมนูหลัก">
      <ul className={vertical ? "flex flex-col gap-1" : "flex items-center gap-1"}>
        {LINKS.map((link) => {
          const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-10 items-center rounded-md px-3 text-sm font-medium transition ${
                  active ? "bg-emerald-50 text-emerald-800" : "text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
