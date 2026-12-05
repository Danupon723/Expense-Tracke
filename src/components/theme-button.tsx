"use client";

import { useSyncExternalStore } from "react";

import { getPreferenceSnapshot, getServerPreference, setThemePreference, subscribe } from "@/components/theme-store";
import { MonitorIcon, MoonIcon, SunIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import type { ThemePreference } from "@/lib/theme";

const ORDER: ThemePreference[] = ["light", "dark", "system"];
const NAME: Record<ThemePreference, string> = { light: "สว่าง", dark: "มืด", system: "ตามระบบ" };

/**
 * ปุ่มสลับธีมแบบปุ่มเดียว (มือถือ): สว่าง → มืด → ตามระบบ → สว่าง …
 * ไอคอนทั้งสามซ้อนกัน ตัวที่ใช้อยู่หมุน/ขยายเข้ามา ตัวอื่นหมุนหาย (transform + opacity เท่านั้น)
 * ป้ายชื่อบอกทั้งธีมปัจจุบันและธีมถัดไป · จอใหญ่ใช้ <ThemeToggle> แบบกลุ่มปุ่มแทน
 */
export function ThemeButton({ className }: { className?: string }) {
  const preference = useSyncExternalStore(subscribe, getPreferenceSnapshot, getServerPreference);
  const next = ORDER[(ORDER.indexOf(preference) + 1) % ORDER.length];
  const icons: [ThemePreference, React.ReactNode][] = [
    ["light", <SunIcon key="l" className="size-5" />],
    ["dark", <MoonIcon key="d" className="size-5" />],
    ["system", <MonitorIcon key="s" className="size-5" />],
  ];
  return (
    <button
      type="button"
      onClick={() => setThemePreference(next)}
      title={`ธีม: ${NAME[preference]}`}
      className={cn(
        "press relative inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line-strong bg-surface text-ink hover:bg-sunken",
        className,
      )}
    >
      {icons.map(([p, icon]) => (
        <span
          key={p}
          aria-hidden
          className={cn(
            "absolute inset-0 flex items-center justify-center transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none",
            p === preference ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-50 opacity-0",
          )}
        >
          {icon}
        </span>
      ))}
      <span className="sr-only">
        ธีม: {NAME[preference]} — กดเพื่อเปลี่ยนเป็น{NAME[next]}
      </span>
    </button>
  );
}
