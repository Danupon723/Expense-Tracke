import Link from "next/link";

import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import { PAGE_SIZE, toSearchParams, type TxFilters } from "@/lib/tx-filters";

const linkClass =
  "inline-flex min-h-10 items-center gap-1 rounded-xl border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors hover:bg-sunken";
const disabledClass = "inline-flex min-h-10 items-center gap-1 rounded-xl border border-line px-3 text-sm font-medium text-ink-soft opacity-60";

/** แบ่งหน้าด้วยลิงก์ (เก็บตัวกรองทั้งหมดใน URL — ย้อนกลับ/แชร์ได้) */
export function Pagination({ filters, count }: { filters: TxFilters; count: number }) {
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  if (pages <= 1) return null;
  const page = Math.min(filters.page, pages);
  const href = (p: number) => {
    const qs = toSearchParams({ ...filters, page: p }).toString();
    return `/transactions${qs ? `?${qs}` : ""}`;
  };
  const from = (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(count, page * PAGE_SIZE);

  return (
    <nav aria-label="เปลี่ยนหน้า" className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-ink-soft">
        แสดง <span className="money text-ink">{from.toLocaleString("th-TH")}–{to.toLocaleString("th-TH")}</span> จาก{" "}
        <span className="money text-ink">{count.toLocaleString("th-TH")}</span> รายการ · หน้า {page.toLocaleString("th-TH")}/{pages.toLocaleString("th-TH")}
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={href(page - 1)} scroll rel="prev" className={linkClass}>
            <ChevronLeftIcon /> ก่อนหน้า
          </Link>
        ) : (
          <span aria-disabled="true" className={disabledClass}>
            <ChevronLeftIcon /> ก่อนหน้า
          </span>
        )}
        {page < pages ? (
          <Link href={href(page + 1)} scroll rel="next" className={linkClass}>
            ถัดไป <ChevronRightIcon />
          </Link>
        ) : (
          <span aria-disabled="true" className={disabledClass}>
            ถัดไป <ChevronRightIcon />
          </span>
        )}
      </div>
    </nav>
  );
}
