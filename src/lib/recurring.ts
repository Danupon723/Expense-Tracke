// logic วันที่ของรายการประจำ — pure function (ทดสอบได้)
// ต้องตรงกับ public.generate_recurring_transactions() ใน 004_recurring.sql:
//   วันที่ของเดือน > จำนวนวันในเดือน → ใช้วันสุดท้ายของเดือน (31 → 28/29/30)
// ทำงานกับ "YYYY-MM-DD" ล้วน (คิดใน UTC) จึงไม่ขึ้นกับเขตเวลาของเครื่อง

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const pad = (n: number) => String(n).padStart(2, "0");

/** จำนวนวันในเดือน (month: 1–12) — ก.พ. ปีอธิกสุรทินได้ 29 */
export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** วันที่ครบกำหนดของเดือนนั้น: ถ้า day เกินจำนวนวันในเดือน ใช้วันสุดท้าย */
export function occurrenceInMonth(year: number, month: number, dayOfMonth: number): string {
  const day = Math.min(dayOfMonth, daysInMonth(year, month));
  return `${year}-${pad(month)}-${pad(day)}`;
}

function parse(date: string): { year: number; month: number; day: number } {
  const m = ISO_DATE.exec(date);
  if (!m) throw new Error(`invalid date: ${date}`);
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
}

export type RecurringRule = {
  day_of_month: number;
  start_date: string;
  end_date: string | null;
  is_active: boolean;
  last_generated_on: string | null;
};

/**
 * งวดถัดไปที่ยังไม่ถูกสร้าง ณ วัน `today` (YYYY-MM-DD ตามเวลาไทย)
 * = งวดแรกที่ ≥ max(start_date, today) และ > last_generated_on
 * คืน null ถ้าปิดใช้งาน หรือเลยวันสิ้นสุดแล้ว
 */
export function nextOccurrence(rule: RecurringRule, today: string): string | null {
  if (!rule.is_active) return null;

  let from = rule.start_date > today ? rule.start_date : today;
  if (rule.last_generated_on && rule.last_generated_on >= from) {
    // งวดของวันนี้ถูกสร้างไปแล้ว → เริ่มหาจากวันถัดไป
    const d = new Date(`${rule.last_generated_on}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 1);
    from = d.toISOString().slice(0, 10);
  }

  let { year, month } = parse(from);
  // งวดของเดือนนี้ผ่านไปแล้วหรือยัง? ถ้าผ่านแล้ว ไปเดือนถัดไป (มากสุด 2 รอบ)
  for (let i = 0; i < 2; i++) {
    const candidate = occurrenceInMonth(year, month, rule.day_of_month);
    if (candidate >= from) {
      return rule.end_date && candidate > rule.end_date ? null : candidate;
    }
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return null; // ไม่ควรถึงตรงนี้
}

/** คำอธิบายรอบ เช่น "ทุกวันที่ 15 ของเดือน" / "ทุกวันที่ 31 (หรือวันสุดท้ายของเดือน)" */
export function describeSchedule(dayOfMonth: number): string {
  return dayOfMonth >= 29
    ? `ทุกวันที่ ${dayOfMonth} ของเดือน (หรือวันสุดท้ายของเดือน ถ้าเดือนนั้นสั้นกว่า)`
    : `ทุกวันที่ ${dayOfMonth} ของเดือน`;
}

/** จำนวนวันจาก `from` ถึง `to` (ทั้งคู่ YYYY-MM-DD, นับเป็น UTC) */
export function daysBetween(from: string, to: string): number {
  const ms = (d: string) => new Date(`${d}T00:00:00Z`).getTime();
  return Math.round((ms(to) - ms(from)) / 86_400_000);
}

/** ข้อความบอกว่าครั้งถัดไปเมื่อไร: "วันนี้" / "พรุ่งนี้" / "อีก 5 วัน" */
export function relativeDays(next: string, today: string): string {
  const n = daysBetween(today, next);
  if (n <= 0) return "วันนี้";
  if (n === 1) return "พรุ่งนี้";
  return `อีก ${n} วัน`;
}
