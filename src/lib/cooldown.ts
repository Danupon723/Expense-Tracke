// นับถอยหลังก่อนส่งอีเมลซ้ำ (pure)

export const RESEND_COOLDOWN_SECONDS = 60;

/** วินาทีที่เหลือจนถึงเวลา `until` (ms) — ปัดขึ้น ไม่ติดลบ; ค่าเสีย → 0 */
export function remainingSeconds(until: number | null | undefined, now: number): number {
  if (typeof until !== "number" || !Number.isFinite(until)) return 0;
  return Math.max(0, Math.ceil((until - now) / 1000));
}

/** อ่านค่า "until" ที่เก็บไว้ (ข้อความ) — ผิดรูปแบบ → null */
export function parseUntil(raw: string | null): number | null {
  if (!raw || !/^\d{10,16}$/.test(raw)) return null;
  return Number(raw);
}
