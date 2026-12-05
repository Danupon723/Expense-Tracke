"use client";

import { useSyncExternalStore } from "react";

import { getServerSnapshot, getSnapshot, setHidden, subscribe } from "@/components/privacy-store";
import { EyeIcon, EyeOffIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

/** ปุ่มซ่อน/แสดงยอดเงิน — เป็น toggle button (aria-pressed) มีป้ายชื่อชัดเจน */
export function PrivacyToggle({ className }: { className?: string }) {
  const hidden = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const label = hidden ? "แสดงยอดเงิน" : "ซ่อนยอดเงิน";
  return (
    <button
      type="button"
      aria-pressed={hidden}
      onClick={() => setHidden(!hidden)}
      title={label}
      className={cn(
        "inline-flex size-10 items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface text-ink-soft transition-colors hover:bg-sunken hover:text-ink aria-pressed:border-brand-200 aria-pressed:bg-brand-50 aria-pressed:text-brand-800",
        className,
      )}
    >
      {hidden ? <EyeOffIcon className="size-5" /> : <EyeIcon className="size-5" />}
      <span className="sr-only">{label}</span>
    </button>
  );
}

/** รายการในเมนูผู้ใช้ (มือถือ) — ซ่อน/แสดงยอดเงิน */
export function PrivacyMenuItem({ className }: { className?: string }) {
  const hidden = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return (
    <button type="button" role="menuitemcheckbox" aria-checked={hidden} onClick={() => setHidden(!hidden)} className={className}>
      {hidden ? <EyeOffIcon className="size-4 text-ink-soft" /> : <EyeIcon className="size-4 text-ink-soft" />}
      {hidden ? "แสดงยอดเงิน" : "ซ่อนยอดเงิน"}
    </button>
  );
}
