// ฟังก์ชันจัดรูปแบบ ใช้ได้ทั้ง client และ server (ไม่มี dependency)

const THB = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 1234.5 → "฿1,234.50" */
export function formatTHB(amount: number | string): string {
  const n = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(n)) return "-";
  return THB.format(n);
}

const THAI_DATE = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "medium",
  timeZone: "UTC",
});

/**
 * "2026-11-29" → "29 พ.ย. 2569" (ปฏิทินพุทธศักราช)
 * ค่า date ของ Postgres ไม่มีเวลา/โซนเวลา จึงตีความเป็น UTC เพื่อไม่ให้วันเลื่อน
 */
export function formatThaiDate(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return THAI_DATE.format(d);
}

/** วันที่วันนี้ตามเวลาประเทศไทย ในรูป "YYYY-MM-DD" (ใช้เป็นค่า default ของ <input type="date">) */
export function todayInBangkok(now: Date = new Date()): string {
  // en-CA ให้รูปแบบ YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(now);
}
