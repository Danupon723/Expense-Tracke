"use client";

import { useId, type ReactNode } from "react";

import { cn } from "@/lib/cn";

export type SegmentedOption<T extends string> = { value: T; label: string; icon?: ReactNode };

/**
 * ตัวเลือกแบบเลือกได้ 1 อย่าง เป็น radio group จริง
 * คีย์บอร์ด: Tab เข้า/ออกทั้งกลุ่ม · ลูกศรซ้าย/ขวา (หรือขึ้น/ลง) เปลี่ยนตัวเลือก · มี focus ring ชัด
 * สถานะปัจจุบัน: ตัวที่เลือกเปลี่ยนพื้น + ขอบ (ไม่ใช้สีอย่างเดียว) และ screen reader อ่านว่าเลือกอยู่
 */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  hideLabel = false,
  collapseUnselected = false,
  size = "md",
  className,
}: {
  label: string;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** ซ่อนป้ายกลุ่มจากสายตา (ยังอ่านได้ด้วย screen reader) */
  hideLabel?: boolean;
  /** แสดงข้อความเฉพาะตัวที่เลือก (ตัวอื่นเหลือไอคอน) — ประหยัดที่บน navbar */
  collapseUnselected?: boolean;
  size?: "sm" | "md";
  className?: string;
}) {
  const name = useId();
  return (
    <fieldset className={cn("min-w-0", className)}>
      <legend className={hideLabel ? "sr-only" : "mb-1 text-sm font-medium text-zinc-700"}>{label}</legend>
      <div className="inline-flex rounded-xl border border-line-strong bg-surface p-0.5">
        {options.map((opt) => {
          const selected = value === opt.value;
          const showText = !collapseUnselected || selected || !opt.icon;
          return (
            <label
              key={opt.value}
              title={opt.label}
              className={cn(
                "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[0.6rem] px-2.5 text-sm font-medium transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-focus",
                size === "sm" ? "min-h-8" : "min-h-10",
                selected ? "bg-brand-100 text-brand-800 shadow-[inset_0_0_0_1px_var(--color-brand-200)]" : "text-ink-soft hover:bg-sunken hover:text-ink",
              )}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={selected}
                onChange={() => onChange(opt.value)}
                className="sr-only"
              />
              {opt.icon}
              <span className={showText ? (collapseUnselected ? "max-sm:sr-only" : undefined) : "sr-only"}>{opt.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
