"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";

import { buttonClass } from "@/components/ui/button";
import { controlClass } from "@/components/ui/field";
import { CloseIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import {
  activeFilterCount,
  NO_CATEGORY,
  RANGE_LABELS,
  RANGE_PRESETS,
  toSearchParams,
  type RangePreset,
  type TxFilters,
} from "@/lib/tx-filters";
import type { Category } from "@/types/database";

const SEARCH_DEBOUNCE_MS = 400;

const chip = (active: boolean) =>
  cn(
    "inline-flex min-h-9 items-center rounded-full border px-3 text-sm font-medium transition-colors",
    active ? "border-brand-600 bg-brand-100 text-brand-800" : "border-line-strong bg-surface text-ink hover:bg-sunken",
  );

/**
 * ค้นหา + ตัวกรองของหน้ารายการ — สถานะทั้งหมดอยู่ใน URL (แชร์ลิงก์/กดย้อนกลับได้)
 * ประเภท/หมวด/ช่วงวันที่ใช้ทันทีที่เลือก · คำค้นใช้หลังหยุดพิมพ์ครู่หนึ่ง · ช่วงจำนวนเงินใช้เมื่อกด "ใช้ตัวกรอง"/Enter
 */
export function TransactionFilters({ filters, categories }: { filters: TxFilters; categories: Category[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  const [q, setQ] = useState(filters.q);
  const [min, setMin] = useState(filters.min?.toString() ?? "");
  const [max, setMax] = useState(filters.max?.toString() ?? "");
  const [from, setFrom] = useState(filters.from ?? "");
  const [to, setTo] = useState(filters.to ?? "");

  // URL เปลี่ยนจากภายนอก (กดย้อนกลับ/ล้างตัวกรอง) → ซิงก์ช่องกรอกให้ตรง (ปรับ state ระหว่าง render ตามแนวทางของ React)
  const [seen, setSeen] = useState(filters);
  if (seen !== filters) {
    setSeen(filters);
    setQ(filters.q);
    setMin(filters.min?.toString() ?? "");
    setMax(filters.max?.toString() ?? "");
    setFrom(filters.from ?? "");
    setTo(filters.to ?? "");
  }

  function go(next: Partial<TxFilters>, mode: "push" | "replace" = "push") {
    const merged: TxFilters = { ...filters, ...next };
    const qs = toSearchParams(merged).toString();
    startTransition(() => {
      const url = qs ? `${pathname}?${qs}` : pathname;
      if (mode === "replace") router.replace(url, { scroll: false });
      else router.push(url, { scroll: false });
    });
  }

  // คำค้น: หน่วงเวลาแล้วใช้ (replace เพื่อไม่ให้ประวัติเต็มไปด้วยตัวอักษรทีละตัว)
  const lastApplied = useRef(filters.q);
  useEffect(() => {
    lastApplied.current = filters.q;
  }, [filters.q]);
  useEffect(() => {
    const trimmed = q.trim();
    if (trimmed === lastApplied.current) return;
    const t = setTimeout(() => {
      lastApplied.current = trimmed;
      go({ q: trimmed }, "replace");
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
    // go เปลี่ยนทุก render แต่เราสนใจเฉพาะเมื่อ q เปลี่ยน
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  function toNumber(v: string): number | null {
    const n = Number(v.trim().replace(/,/g, ""));
    return v.trim() !== "" && Number.isFinite(n) && n >= 0 ? n : null;
  }

  function applyAdvanced(e?: FormEvent) {
    e?.preventDefault();
    go({
      q: q.trim(),
      min: toNumber(min),
      max: toNumber(max),
      ...(filters.range === "custom" ? { from: from || null, to: to || null } : {}),
    });
  }

  function chooseRange(r: RangePreset | null) {
    go(r === "custom" ? { range: "custom", from: from || null, to: to || null } : { range: r, from: null, to: null });
  }

  const activeCount = activeFilterCount(filters);
  const advancedActive = filters.type !== null || filters.category !== null || filters.range !== null || filters.min !== null || filters.max !== null;
  const typeOptions: { value: TxFilters["type"]; label: string }[] = [
    { value: null, label: "ทั้งหมด" },
    { value: "income", label: "รายรับ" },
    { value: "expense", label: "รายจ่าย" },
  ];
  const catOptions = categories.filter((c) => !filters.type || c.type === filters.type);

  return (
    <form onSubmit={applyAdvanced} role="search" aria-label="ค้นหาและกรองรายการ" className="space-y-3">
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="tx-search" className="sr-only">
            ค้นหาจากบันทึกช่วยจำ
          </label>
          <input
            id="tx-search"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            maxLength={100}
            placeholder="ค้นหาจากบันทึกช่วยจำ เช่น กาแฟ"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className={cn(controlClass, "w-full")}
          />
        </div>
        {activeCount > 0 && (
          <a href={pathname} className={buttonClass({ variant: "secondary", className: "shrink-0" })}>
            <CloseIcon className="size-4" /> ล้าง ({activeCount})
          </a>
        )}
      </div>

      <details open={advancedActive || undefined} className="group rounded-xl border border-line bg-surface">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-4 text-sm font-medium text-ink [&::-webkit-details-marker]:hidden">
          <span>ตัวกรองเพิ่มเติม</span>
          <span aria-hidden className="text-ink-soft transition-transform group-open:rotate-180">
            ▾
          </span>
        </summary>

        <div className="space-y-4 border-t border-line p-4">
          <fieldset>
            <legend className="text-sm font-medium text-ink">ประเภท</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {typeOptions.map((o) => (
                <button
                  key={o.label}
                  type="button"
                  aria-pressed={filters.type === o.value}
                  onClick={() =>
                    go({
                      type: o.value,
                      // หมวดที่เลือกไว้เป็นของอีกประเภท → ล้างทิ้ง
                      category:
                        o.value && filters.category && filters.category !== NO_CATEGORY && !categories.some((c) => c.id === filters.category && c.type === o.value)
                          ? null
                          : filters.category,
                    })
                  }
                  className={chip(filters.type === o.value)}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="tx-category" className="block text-sm font-medium text-ink">
              หมวดหมู่
            </label>
            <select
              id="tx-category"
              value={filters.category ?? ""}
              onChange={(e) => go({ category: e.target.value || null })}
              className={cn(controlClass, "mt-1 w-full sm:max-w-xs")}
            >
              <option value="">ทุกหมวดหมู่</option>
              <option value={NO_CATEGORY}>ไม่ระบุหมวดหมู่</option>
              {catOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {filters.type ? "" : c.type === "income" ? " (รายรับ)" : " (รายจ่าย)"}
                </option>
              ))}
            </select>
          </div>

          <fieldset>
            <legend className="text-sm font-medium text-ink">ช่วงวันที่</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" aria-pressed={filters.range === null} onClick={() => chooseRange(null)} className={chip(filters.range === null)}>
                ทั้งหมด
              </button>
              {RANGE_PRESETS.map((r) => (
                <button key={r} type="button" aria-pressed={filters.range === r} onClick={() => chooseRange(r)} className={chip(filters.range === r)}>
                  {RANGE_LABELS[r]}
                </button>
              ))}
            </div>
            {filters.range === "custom" && (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:max-w-md">
                <div>
                  <label htmlFor="tx-from" className="block text-sm text-ink-soft">
                    ตั้งแต่วันที่
                  </label>
                  <input id="tx-from" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} onBlur={() => applyAdvanced()} className={cn(controlClass, "mt-1 w-full")} />
                </div>
                <div>
                  <label htmlFor="tx-to" className="block text-sm text-ink-soft">
                    ถึงวันที่
                  </label>
                  <input id="tx-to" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} onBlur={() => applyAdvanced()} className={cn(controlClass, "mt-1 w-full")} />
                </div>
              </div>
            )}
          </fieldset>

          <fieldset>
            <legend className="text-sm font-medium text-ink">ช่วงจำนวนเงิน (บาท)</legend>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:max-w-md">
              <div>
                <label htmlFor="tx-min" className="block text-sm text-ink-soft">
                  ตั้งแต่
                </label>
                <input id="tx-min" inputMode="decimal" autoComplete="off" placeholder="0" value={min} onChange={(e) => setMin(e.target.value)} className={cn(controlClass, "mt-1 w-full text-right money")} />
              </div>
              <div>
                <label htmlFor="tx-max" className="block text-sm text-ink-soft">
                  ไม่เกิน
                </label>
                <input id="tx-max" inputMode="decimal" autoComplete="off" placeholder="ไม่จำกัด" value={max} onChange={(e) => setMax(e.target.value)} className={cn(controlClass, "mt-1 w-full text-right money")} />
              </div>
            </div>
          </fieldset>

          <button type="submit" className={buttonClass({ variant: "secondary" })}>
            ใช้ตัวกรอง
          </button>
        </div>
      </details>

      <p role="status" aria-live="polite" className="sr-only">
        {pending ? "กำลังกรองรายการ" : ""}
      </p>
    </form>
  );
}
