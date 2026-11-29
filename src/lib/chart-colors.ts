// สีกราฟ — มาจาก reference palette ของ dataviz skill (ผ่าน validator แล้ว: CVD-safe, ลำดับคงที่)
// ห้ามสุ่มหรือวนสี: หมวดที่ 9+ ถูกรวมเป็น "อื่นๆ" (สีเทา) ใน groupExpensesByCategory
// บางสี contrast < 3:1 บนพื้นขาว → ต้องมีตาราง/ป้ายกำกับเสมอ (มีแล้วทั้งสองกราฟ)

/** ช่องสีหมวดหมู่ 0–7 (ลำดับมีผลต่อการแยกสีสำหรับคนตาบอดสี — ห้ามสลับ) */
export const CATEGORY_COLORS = [
  "#257de0", // น้ำเงิน
  "#f47230", // ส้ม
  "#00b894", // เขียวอมฟ้า
  "#f2a600", // เหลือง
  "#ee7fac", // ชมพู
  "#008a17", // เขียว
  "#6a4ce2", // ม่วง
  "#ec4647", // แดง
] as const;

/** "ไม่ระบุหมวดหมู่" / "อื่นๆ" */
export const NEUTRAL_COLOR = "#a1a1aa";

/** กราฟแท่งรายรับ vs รายจ่าย (คู่ที่แยกกันชัดที่สุดของ palette) */
export const INCOME_COLOR = CATEGORY_COLORS[0];
export const EXPENSE_COLOR = CATEGORY_COLORS[1];

export function categoryColor(slot: number | null): string {
  return slot === null ? NEUTRAL_COLOR : CATEGORY_COLORS[slot % CATEGORY_COLORS.length];
}
