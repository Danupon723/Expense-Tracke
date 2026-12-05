import { DownloadIcon } from "@/components/ui/icons";
import { formatThaiMonth, lastNMonths, type YearMonth } from "@/lib/dashboard";

const MONTH_OPTIONS = 12;

/**
 * ดาวน์โหลด CSV — ฟอร์ม GET ธรรมดา (ใช้ได้แม้ไม่มี JavaScript)
 * browser ได้ไฟล์ผ่าน Content-Disposition: attachment จาก Route Handler
 */
export function ExportCsv({ currentMonth }: { currentMonth: YearMonth }) {
  const months = lastNMonths(currentMonth, MONTH_OPTIONS).reverse(); // ใหม่ → เก่า

  return (
    <form
      method="get"
      action="/api/transactions/export"
      className="flex flex-wrap items-center gap-2"
      aria-label="ดาวน์โหลดรายการเป็นไฟล์ CSV"
    >
      <label htmlFor="export-month" className="text-sm text-ink-soft">
        ส่งออก
      </label>
      <select
        id="export-month"
        name="month"
        defaultValue={currentMonth}
        className="min-h-10 rounded-xl border border-line-strong bg-surface px-3 text-sm text-ink outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/25"
      >
        {months.map((m) => (
          <option key={m} value={m}>
            {formatThaiMonth(m)}
          </option>
        ))}
        <option value="all">ทั้งหมด</option>
      </select>
      <button
        type="submit"
        className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors hover:bg-sunken"
      >
        <DownloadIcon />
        ดาวน์โหลด CSV
      </button>
    </form>
  );
}
