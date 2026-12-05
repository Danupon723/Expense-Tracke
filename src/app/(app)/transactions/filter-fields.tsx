"use client";

import { useId, useState } from "react";

import { CheckIcon } from "@/components/ui/icons";
import { controlClass } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { NO_CATEGORY, RANGE_LABELS, RANGE_PRESETS, type RangePreset, type TxFilters } from "@/lib/tx-filters";
import type { Category } from "@/types/database";

/** ส่วนของตัวกรองที่แก้ในแผงนี้ (คำค้นและการเรียงอยู่แถบด้านบน) */
export type FilterDraft = Pick<TxFilters, "type" | "categories" | "range" | "from" | "to" | "min" | "max">;

const chip = (active: boolean) =>
  cn(
    "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors",
    active ? "border-brand-600 bg-brand-100 text-brand-800" : "border-line-strong bg-surface text-ink hover:bg-sunken",
  );

const toNumber = (v: string): number | null => {
  const n = Number(v.trim().replace(/,/g, ""));
  return v.trim() !== "" && Number.isFinite(n) && n >= 0 ? n : null;
};

/**
 * ช่องตัวกรอง: ประเภท · หมวดหมู่ (เลือกได้หลายหมวด) · ช่วงวันที่ · ช่วงจำนวนเงิน
 * ใช้ซ้ำทั้งแผงบนเดสก์ท็อป (onChange ใช้ทันที) และ bottom sheet บนมือถือ (onChange แค่เก็บร่าง รอกด "ใช้ตัวกรอง")
 */
export function FilterFields({
  value,
  categories,
  onChange,
}: {
  value: FilterDraft;
  categories: Category[];
  onChange: (patch: Partial<FilterDraft>) => void;
}) {
  const uid = useId(); // แผงเดสก์ท็อปกับ sheet มือถืออยู่ใน DOM พร้อมกัน → id ต้องไม่ซ้ำ
  const [min, setMin] = useState(value.min?.toString() ?? "");
  const [max, setMax] = useState(value.max?.toString() ?? "");
  const [from, setFrom] = useState(value.from ?? "");
  const [to, setTo] = useState(value.to ?? "");

  // ค่าจากภายนอกเปลี่ยน (กดย้อนกลับ/ลบป้าย/ล้าง) → ซิงก์ช่องกรอกให้ตรง (ปรับ state ระหว่าง render ตามแนวทางของ React)
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setMin(value.min?.toString() ?? "");
    setMax(value.max?.toString() ?? "");
    setFrom(value.from ?? "");
    setTo(value.to ?? "");
  }

  const types: { value: FilterDraft["type"]; label: string }[] = [
    { value: null, label: "ทั้งหมด" },
    { value: "income", label: "รายรับ" },
    { value: "expense", label: "รายจ่าย" },
  ];
  const visibleCats = categories.filter((c) => !value.type || c.type === value.type);
  const toggleCat = (id: string) =>
    onChange({ categories: value.categories.includes(id) ? value.categories.filter((c) => c !== id) : [...value.categories, id] });

  function chooseRange(r: RangePreset | null) {
    onChange(r === "custom" ? { range: "custom", from: from || null, to: to || null } : { range: r, from: null, to: null });
  }
  const commitDates = (f: string, t: string) => onChange({ range: "custom", from: f || null, to: t || null });
  const commitAmounts = () => onChange({ min: toNumber(min), max: toNumber(max) });

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="text-sm font-medium text-ink">ประเภท</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {types.map((o) => (
            <button
              key={o.label}
              type="button"
              aria-pressed={value.type === o.value}
              onClick={() => onChange({ type: o.value })}
              className={chip(value.type === o.value)}
            >
              {value.type === o.value && <CheckIcon className="size-3.5" />}
              {o.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-medium text-ink">
          หมวดหมู่ <span className="font-normal text-ink-soft">(เลือกได้หลายหมวด)</span>
        </legend>
        <div className="mt-2 flex max-h-44 flex-wrap gap-2 overflow-y-auto p-0.5">
          <button type="button" aria-pressed={value.categories.length === 0} onClick={() => onChange({ categories: [] })} className={chip(value.categories.length === 0)}>
            {value.categories.length === 0 && <CheckIcon className="size-3.5" />}
            ทุกหมวด
          </button>
          <button type="button" aria-pressed={value.categories.includes(NO_CATEGORY)} onClick={() => toggleCat(NO_CATEGORY)} className={chip(value.categories.includes(NO_CATEGORY))}>
            {value.categories.includes(NO_CATEGORY) && <CheckIcon className="size-3.5" />}
            ไม่ระบุหมวดหมู่
          </button>
          {visibleCats.map((c) => {
            const on = value.categories.includes(c.id);
            return (
              <button key={c.id} type="button" aria-pressed={on} onClick={() => toggleCat(c.id)} className={chip(on)}>
                {on && <CheckIcon className="size-3.5" />}
                {c.name}
                {!value.type && <span className="text-xs font-normal text-ink-soft">{c.type === "income" ? "รับ" : "จ่าย"}</span>}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-medium text-ink">ช่วงวันที่</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" aria-pressed={value.range === null} onClick={() => chooseRange(null)} className={chip(value.range === null)}>
            {value.range === null && <CheckIcon className="size-3.5" />}
            ทั้งหมด
          </button>
          {RANGE_PRESETS.map((r) => (
            <button key={r} type="button" aria-pressed={value.range === r} onClick={() => chooseRange(r)} className={chip(value.range === r)}>
              {value.range === r && <CheckIcon className="size-3.5" />}
              {RANGE_LABELS[r]}
            </button>
          ))}
        </div>
        {value.range === "custom" && (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:max-w-md">
            <div>
              <label htmlFor={`${uid}-from`} className="block text-sm text-ink-soft">
                ตั้งแต่วันที่
              </label>
              <input
                id={`${uid}-from`}
                type="date"
                value={from}
                max={to || undefined}
                onChange={(e) => {
                  setFrom(e.target.value);
                  commitDates(e.target.value, to);
                }}
                className={cn(controlClass, "mt-1 w-full")}
              />
            </div>
            <div>
              <label htmlFor={`${uid}-to`} className="block text-sm text-ink-soft">
                ถึงวันที่
              </label>
              <input
                id={`${uid}-to`}
                type="date"
                value={to}
                min={from || undefined}
                onChange={(e) => {
                  setTo(e.target.value);
                  commitDates(from, e.target.value);
                }}
                className={cn(controlClass, "mt-1 w-full")}
              />
            </div>
          </div>
        )}
      </fieldset>

      <fieldset>
        <legend className="text-sm font-medium text-ink">ช่วงจำนวนเงิน (บาท)</legend>
        <div className="mt-2 grid grid-cols-2 gap-3 sm:max-w-md">
          <div>
            <label htmlFor={`${uid}-min`} className="block text-sm text-ink-soft">
              ขั้นต่ำ
            </label>
            <input
              id={`${uid}-min`}
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              value={min}
              onChange={(e) => setMin(e.target.value)}
              onBlur={commitAmounts}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), commitAmounts())}
              className={cn(controlClass, "money mt-1 w-full text-right")}
            />
          </div>
          <div>
            <label htmlFor={`${uid}-max`} className="block text-sm text-ink-soft">
              สูงสุด
            </label>
            <input
              id={`${uid}-max`}
              inputMode="decimal"
              autoComplete="off"
              placeholder="ไม่จำกัด"
              value={max}
              onChange={(e) => setMax(e.target.value)}
              onBlur={commitAmounts}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), commitAmounts())}
              className={cn(controlClass, "money mt-1 w-full text-right")}
            />
          </div>
        </div>
      </fieldset>
    </div>
  );
}
