import { DownloadIcon } from "@/components/ui/icons";
import { hasActiveFilters, toSearchParams, type TxFilters } from "@/lib/tx-filters";

/**
 * ดาวน์โหลด CSV ตามตัวกรองที่ใช้อยู่ตอนนี้ — ลิงก์ GET ธรรมดา (ใช้ได้แม้ไม่มี JavaScript)
 * ส่งตัวกรองชุดเดียวกับที่หน้าใช้ (ไม่รวมเลขหน้า: ส่งออกทุกรายการที่ตรงกับตัวกรอง ไม่ใช่เฉพาะหน้านี้)
 * browser ได้ไฟล์ผ่าน Content-Disposition: attachment จาก Route Handler
 */
export function ExportCsv({ filters, count }: { filters: TxFilters; count?: number | null }) {
  const qs = toSearchParams({ ...filters, page: 1 }).toString();
  const filtered = hasActiveFilters(filters);
  return (
    <a
      href={`/api/transactions/export${qs ? `?${qs}` : ""}`}
      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors hover:bg-sunken"
    >
      <DownloadIcon />
      ดาวน์โหลด CSV
      <span className="font-normal text-ink-soft">
        {filtered ? "(ตามตัวกรอง" : "(ทุกรายการ"}
        {typeof count === "number" ? ` ${count.toLocaleString("th-TH")} รายการ` : ""})
      </span>
    </a>
  );
}
