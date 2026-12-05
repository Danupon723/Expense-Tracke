"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { logout } from "@/app/(auth)/actions";
import { InstallAppButton } from "@/components/install-app-button";
import { PrivacyMenuItem } from "@/components/privacy-toggle";
import { ChevronDownIcon, LogoutIcon, TagIcon, UserIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

/** เมนูผู้ใช้: อีเมล · บัญชีของฉัน · ออกจากระบบ — Esc/คลิกนอกเมนู = ปิด, ลูกศรขึ้น/ลงเลื่อนระหว่างรายการ */
export function UserMenu({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const initial = (email.trim()[0] ?? "?").toUpperCase();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        const items = [...(rootRef.current?.querySelectorAll<HTMLElement>("[role^=menuitem]") ?? [])];
        if (items.length === 0) return;
        e.preventDefault();
        const i = items.indexOf(document.activeElement as HTMLElement);
        const next = e.key === "ArrowDown" ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
        items[next].focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const item =
    "flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-ink transition-colors hover:bg-sunken";

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="press inline-flex size-10 items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface p-0 text-ink hover:bg-sunken sm:size-auto sm:h-10 sm:pl-1 sm:pr-3"
      >
        <span aria-hidden className="flex size-8 items-center justify-center rounded-lg bg-brand-100 text-sm font-semibold text-brand-800">
          {initial}
        </span>
        <span className="hidden max-w-[11rem] truncate text-sm sm:block">{email}</span>
        <span className="sr-only sm:hidden">เมนูผู้ใช้</span>
        <ChevronDownIcon className={cn("hidden size-4 text-ink-soft transition-transform sm:block", open && "rotate-180")} />
      </button>

      <div
        id={panelId}
        role="menu"
        aria-label="เมนูผู้ใช้"
        hidden={!open}
        className="absolute right-0 top-full z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-surface p-1.5 shadow-pop"
      >
        <div className="px-3 py-2">
          <p className="text-xs text-ink-soft">เข้าสู่ระบบด้วย</p>
          <p className="truncate text-sm font-medium text-ink" title={email}>
            {email}
          </p>
        </div>
        <div className="my-1 border-t border-line" />
        <Link href="/categories" role="menuitem" onClick={() => setOpen(false)} className={item}>
          <TagIcon className="size-4 text-ink-soft" />
          จัดการหมวดหมู่
        </Link>
        <Link href="/account" role="menuitem" onClick={() => setOpen(false)} className={item}>
          <UserIcon className="size-4 text-ink-soft" />
          บัญชีของฉัน
        </Link>
        {/* มือถือ: ปุ่มที่ไม่มีที่ในแถบบน (จอ lg ขึ้นไปมีปุ่มในแถบบน/แถบข้างอยู่แล้ว) */}
        <div className="lg:hidden">
          <PrivacyMenuItem className={item} />
          <InstallAppButton menuItemClass={item} />
        </div>
        <form action={logout}>
          <button type="submit" role="menuitem" className={cn(item, "text-danger-700")}>
            <LogoutIcon className="size-4" />
            ออกจากระบบ
          </button>
        </form>
      </div>
    </div>
  );
}
