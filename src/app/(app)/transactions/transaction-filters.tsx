"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";

import { Modal } from "@/components/modal";
import { Button, Spinner } from "@/components/ui/button";
import { controlClass } from "@/components/ui/field";
import { CloseIcon, FilterIcon, SearchIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import {
  activeFilterCount,
  describeFilters,
  EMPTY_FILTERS,
  NO_CATEGORY,
  SORT_LABELS,
  SORTS,
  toSearchParams,
  type TxFilters,
  type TxSort,
} from "@/lib/tx-filters";
import type { Category } from "@/types/database";

import { FilterFields, type FilterDraft } from "./filter-fields";

/** หน่วงเวลาหลังหยุดพิมพ์ก่อนค้นหา */
const SEARCH_DEBOUNCE_MS = 300;

const draftOf = (f: TxFilters): FilterDraft => ({ type: f.type, categories: f.categories, range: f.range, from: f.from, to: f.to, min: f.min, max: f.max });

/**
 * ค้นหา + ตัวกรอง + เรียงลำดับของหน้ารายการ — สถานะทั้งหมดอยู่ใน URL (แชร์ลิงก์/กดย้อนกลับ/รีเฟรชได้)
 * เดสก์ท็อป: แผงตัวกรองด้านบนรายการ (ใช้ทันทีที่เลือก) · มือถือ: ปุ่ม "ตัวกรอง" เปิด bottom sheet (กด "ใช้ตัวกรอง" เพื่อใช้)
 * `children` = ผลลัพธ์ (Server Component) — ระหว่างโหลดจะจางลงและมี aria-busy
 */
export function TransactionFilters({ filters, categories, children }: { filters: TxFilters; categories: Category[]; children?: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [sheetOpen, setSheetOpen] = useState(false);

  const [q, setQ] = useState(filters.q);
  const [seenQ, setSeenQ] = useState(filters.q);
  if (seenQ !== filters.q) {
    // URL เปลี่ยนจากภายนอก (ย้อนกลับ/ล้าง) → ซิงก์ช่องค้นหา
    setSeenQ(filters.q);
    setQ(filters.q);
  }

  function navigate(next: TxFilters, mode: "push" | "replace" = "push") {
    const qs = toSearchParams(next).toString();
    startTransition(() => {
      const url = qs ? `${pathname}?${qs}` : pathname;
      if (mode === "replace") router.replace(url, { scroll: false });
      else router.push(url, { scroll: false });
    });
  }

  /** ใส่ตัวกรองทับของเดิม (เปลี่ยนตัวกรอง/เรียงลำดับ → กลับไปหน้า 1) */
  function apply(patch: Partial<TxFilters>, mode: "push" | "replace" = "push") {
    const merged: TxFilters = { ...filters, ...patch, page: 1 };
    // เปลี่ยนประเภท → เอาหมวดของอีกประเภทออก (หมวด "ไม่ระบุ" ยังอยู่)
    if (patch.type !== undefined && merged.type) {
      const ok = new Set(categories.filter((c) => c.type === merged.type).map((c) => c.id));
      merged.categories = merged.categories.filter((c) => c === NO_CATEGORY || ok.has(c));
    }
    navigate(merged, mode);
  }

  const clearAll = () => navigate({ ...EMPTY_FILTERS, sort: filters.sort });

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
      apply({ q: trimmed }, "replace");
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
    // apply เปลี่ยนทุก render แต่เราสนใจเฉพาะเมื่อคำค้นเปลี่ยน
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const activeCount = activeFilterCount(filters);
  const catNames = new Map(categories.map((c) => [c.id, c.name]));
  const chips = describeFilters(filters, catNames);

  return (
    <div>
      <div role="search" aria-label="ค้นหาและกรองรายการ" className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-0 flex-1 basis-56">
            <label htmlFor="tx-search" className="sr-only">
              ค้นหาจากบันทึกช่วยจำ
            </label>
            <SearchIcon aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
            <input
              id="tx-search"
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              maxLength={100}
              placeholder="ค้นหาจากบันทึกช่วยจำ เช่น กาแฟ"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className={cn(controlClass, "w-full pl-9 pr-9")}
            />
            {pending && <Spinner className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft" />}
          </div>

          <div className="flex gap-2">
            <label htmlFor="tx-sort" className="sr-only">
              เรียงลำดับ
            </label>
            <select id="tx-sort" value={filters.sort} onChange={(e) => apply({ sort: e.target.value as TxSort })} className={cn(controlClass, "min-w-0")}>
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {SORT_LABELS[s]}
                </option>
              ))}
            </select>
            {/* มือถือ/แท็บเล็ต: ตัวกรองอยู่ใน bottom sheet */}
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              aria-haspopup="dialog"
              className={cn(
                "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors hover:bg-sunken lg:hidden",
                activeCount > 0 && "border-brand-600 bg-brand-100 text-brand-800",
              )}
            >
              <FilterIcon />
              ตัวกรอง
              {activeCount > 0 && <span className="money rounded-full bg-brand-600 px-1.5 text-xs text-[#ffffff]">{activeCount}</span>}
              <span className="sr-only">{activeCount > 0 ? ` (ใช้อยู่ ${activeCount} รายการ)` : ""}</span>
            </button>
          </div>
        </div>

        {/* เดสก์ท็อป: แผงตัวกรองด้านบนรายการ */}
        <section aria-label="ตัวกรอง" className="hidden rounded-2xl border border-line bg-surface p-4 shadow-card lg:block">
          <FilterFields value={draftOf(filters)} categories={categories} onChange={(patch) => apply(patch)} />
        </section>
      </div>

      {chips.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="ตัวกรองที่ใช้อยู่">
          <ul className="contents">
            {chips.map((c) => (
              <li key={c.key}>
                <button
                  type="button"
                  onClick={() => apply(c.clear)}
                  aria-label={`ลบตัวกรอง ${c.label}`}
                  className="press inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-full border border-brand-600/40 bg-brand-100 py-1 pl-3 pr-2 text-sm font-medium text-brand-800 transition-colors hover:bg-brand-50"
                >
                  <span className="truncate">{c.label}</span>
                  <CloseIcon className="size-4 shrink-0" />
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={clearAll} className="inline-flex min-h-10 items-center rounded-lg px-2 text-sm font-medium text-ink-soft underline-offset-2 hover:text-ink hover:underline">
            ล้างทั้งหมด
          </button>
        </div>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        {pending ? "กำลังกรองรายการ" : ""}
      </p>

      <Modal open={sheetOpen} title="ตัวกรอง" onClose={() => setSheetOpen(false)}>
        {sheetOpen && (
          <FilterSheet
            filters={filters}
            categories={categories}
            onApply={(draft) => {
              setSheetOpen(false);
              apply(draft);
            }}
            onClear={() => {
              setSheetOpen(false);
              clearAll();
            }}
          />
        )}
      </Modal>

      <div aria-busy={pending} className={cn("mt-4 transition-opacity duration-200 motion-reduce:transition-none", pending && "pointer-events-none opacity-50")}>
        {children}
      </div>
    </div>
  );
}

/** เนื้อหา bottom sheet — แก้ "ร่าง" ก่อน แล้วค่อยใช้พร้อมกันเมื่อกด "ใช้ตัวกรอง" */
function FilterSheet({
  filters,
  categories,
  onApply,
  onClear,
}: {
  filters: TxFilters;
  categories: Category[];
  onApply: (draft: FilterDraft) => void;
  onClear: () => void;
}) {
  const [draft, setDraft] = useState<FilterDraft>(draftOf(filters));

  function change(patch: Partial<FilterDraft>) {
    setDraft((d) => {
      const next = { ...d, ...patch };
      if (patch.type !== undefined && next.type) {
        const ok = new Set(categories.filter((c) => c.type === next.type).map((c) => c.id));
        next.categories = next.categories.filter((c) => c === NO_CATEGORY || ok.has(c));
      }
      return next;
    });
  }

  return (
    <div>
      <FilterFields value={draft} categories={categories} onChange={change} />
      <div className="mt-6 flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onClear}>
          ล้างทั้งหมด
        </Button>
        <Button className="flex-1" onClick={() => onApply(draft)}>
          ใช้ตัวกรอง
        </Button>
      </div>
    </div>
  );
}
