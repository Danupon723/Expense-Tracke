"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";

import { formatThaiMonth, shiftMonth, type YearMonth } from "@/lib/dashboard";

const MONTH_NAMES = Array.from({ length: 12 }, (_, i) =>
  new Intl.DateTimeFormat("th-TH", { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(2026, i, 1)),
  ),
);
const YEARS_BACK = 5;

const selectClass =
  "rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-sm text-zinc-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20";
const navClass =
  "inline-flex size-9 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 transition hover:bg-zinc-50";

/** เลือกเดือน/ปี — ค่าอยู่ใน URL (?month=YYYY-MM) แชร์ลิงก์/กด back ได้ */
export function MonthPicker({ month, currentMonth }: { month: YearMonth; currentMonth: YearMonth }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const [year, mm] = month.split("-");
  const currentYear = Number(currentMonth.slice(0, 4));
  const years = Array.from({ length: YEARS_BACK + 1 }, (_, i) => currentYear - i);

  const href = (ym: YearMonth) => (ym === currentMonth ? pathname : `${pathname}?month=${ym}`);
  const go = (ym: YearMonth) => {
    // เลือกเดือนในอนาคต → ใช้เดือนปัจจุบัน
    const target = ym > currentMonth ? currentMonth : ym;
    startTransition(() => router.push(href(target), { scroll: false }));
  };

  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  const hasNext = next <= currentMonth;

  return (
    <div className="flex flex-wrap items-center gap-2" aria-busy={isPending}>
      <Link href={href(prev)} scroll={false} className={navClass} aria-label={`เดือนก่อนหน้า (${formatThaiMonth(prev)})`}>
        ‹
      </Link>

      <label className="sr-only" htmlFor="month-select">เดือน</label>
      <select
        id="month-select"
        value={mm}
        onChange={(e) => go(`${year}-${e.target.value}`)}
        className={selectClass}
      >
        {MONTH_NAMES.map((name, i) => {
          const value = String(i + 1).padStart(2, "0");
          return (
            <option key={value} value={value} disabled={`${year}-${value}` > currentMonth}>
              {name}
            </option>
          );
        })}
      </select>

      <label className="sr-only" htmlFor="year-select">ปี</label>
      <select
        id="year-select"
        value={year}
        onChange={(e) => go(`${e.target.value}-${mm}`)}
        className={selectClass}
      >
        {years.map((y) => (
          <option key={y} value={y}>
            {y + 543}
          </option>
        ))}
      </select>

      {hasNext ? (
        <Link href={href(next)} scroll={false} className={navClass} aria-label={`เดือนถัดไป (${formatThaiMonth(next)})`}>
          ›
        </Link>
      ) : (
        <span className={`${navClass} cursor-not-allowed opacity-40`} aria-hidden>
          ›
        </span>
      )}

      {month !== currentMonth && (
        <Link href={pathname} scroll={false} className="ml-1 text-sm font-medium text-emerald-700 hover:underline">
          เดือนนี้
        </Link>
      )}
      {isPending && <span className="text-sm text-zinc-500">กำลังโหลด...</span>}
    </div>
  );
}
