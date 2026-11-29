"use client";

import { useId, useSyncExternalStore } from "react";

import { getPreferenceSnapshot, getServerPreference, setThemePreference, subscribe } from "@/components/theme-store";
import type { ThemePreference } from "@/lib/theme";

const OPTIONS: { value: ThemePreference; label: string; icon: React.ReactNode }[] = [
  {
    value: "light",
    label: "สว่าง",
    icon: (
      <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    ),
  },
  {
    value: "dark",
    label: "มืด",
    icon: (
      <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      </svg>
    ),
  },
  {
    value: "system",
    label: "ตามระบบ",
    icon: (
      <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M8 20h8m-4-4v4" />
      </svg>
    ),
  },
];

/**
 * ตัวเลือกธีม 3 แบบ เป็น radio group จริง (ใช้ลูกศรซ้าย/ขวาเลือกได้, Tab เข้าออกทีละกลุ่ม)
 * compact = ไอคอนอย่างเดียว (navbar จอใหญ่) — ชื่อยังอ่านได้ด้วย screen reader และ tooltip
 */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const preference = useSyncExternalStore(subscribe, getPreferenceSnapshot, getServerPreference);
  const name = useId();

  return (
    <fieldset className="min-w-0">
      <legend className={compact ? "sr-only" : "mb-1 text-sm font-medium text-zinc-700"}>ธีม</legend>
      <div className="inline-flex rounded-lg border border-zinc-300 p-0.5">
        {OPTIONS.map((opt) => {
          const selected = preference === opt.value;
          return (
            <label
              key={opt.value}
              title={compact ? `ธีม: ${opt.label}` : undefined}
              className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md px-2 text-sm font-medium transition has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-emerald-700 ${
                selected ? "bg-emerald-50 text-emerald-800" : "text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={selected}
                onChange={() => setThemePreference(opt.value)}
                className="sr-only"
              />
              {opt.icon}
              <span className={compact ? "sr-only" : undefined}>{opt.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
