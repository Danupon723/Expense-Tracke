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
      <label htmlFor="export-month" className="text-sm text-zinc-600">
        ส่งออก
      </label>
      <select
        id="export-month"
        name="month"
        defaultValue={currentMonth}
        className="min-h-9 rounded-lg border border-zinc-300 bg-white px-2 text-sm text-zinc-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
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
        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14" />
        </svg>
        ดาวน์โหลด CSV
      </button>
    </form>
  );
}
