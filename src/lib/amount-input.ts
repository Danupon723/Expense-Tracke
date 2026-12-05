// ช่วยกรอกจำนวนเงิน: จัดรูปแบบขณะพิมพ์ ("1234.5" → "1,234.5") และปุ่มลัด (+50 +100 +500)
// ค่าที่ส่งไป server ใช้ rawAmount() (ไม่มีคอมมา) — server รับทั้งสองแบบอยู่แล้ว แต่เก็บให้สะอาดไว้ก่อน

const MAX_DECIMALS = 2;
const MAX_INTEGER_DIGITS = 10; // ตรงกับ numeric(12,2)

/** ตัดทุกอย่างที่ไม่ใช่ตัวเลข/จุด เหลือจุดเดียว และทศนิยมไม่เกิน 2 ตำแหน่ง (ยังไม่ใส่คอมมา) */
export function rawAmount(input: string): string {
  const cleaned = input.replace(/[^\d.]/g, "");
  const dot = cleaned.indexOf(".");
  if (dot === -1) return cleaned.slice(0, MAX_INTEGER_DIGITS).replace(/^0+(?=\d)/, "");
  const int = cleaned.slice(0, dot).slice(0, MAX_INTEGER_DIGITS).replace(/^0+(?=\d)/, "") || "0";
  const dec = cleaned.slice(dot + 1).replace(/\./g, "").slice(0, MAX_DECIMALS);
  return `${int}.${dec}`;
}

/** "1234567.5" → "1,234,567.5" — เก็บจุดทศนิยมที่ผู้ใช้เพิ่งพิมพ์ ("12." ยังเป็น "12.") */
export function formatAmountInput(input: string): string {
  const raw = rawAmount(input);
  if (raw === "") return "";
  const [int, dec] = raw.split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return dec === undefined ? grouped : `${grouped}.${dec}`;
}

/** บวกจำนวนลัดเข้ากับค่าปัจจุบัน (คิดเป็นสตางค์ ไม่ให้ float เพี้ยน) → ข้อความที่จัดรูปแบบแล้ว */
export function addToAmount(current: string, delta: number): string {
  const satang = Math.round(Number(rawAmount(current) || "0") * 100) + Math.round(delta * 100);
  const baht = Math.max(0, satang) / 100;
  const text = Number.isInteger(baht) ? String(baht) : baht.toFixed(2).replace(/0$/, "");
  return formatAmountInput(text);
}
