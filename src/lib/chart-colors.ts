// สีกราฟ — มาจาก reference palette ของ dataviz skill (ผ่าน validator แล้วทั้งสองธีม: CVD-safe, ลำดับคงที่)
// ห้ามสุ่มหรือวนสี: หมวดที่ 9+ ถูกรวมเป็น "อื่นๆ" (สีเทา) ใน groupExpensesByCategory
// ธีมสว่าง: บางสี contrast < 3:1 บนพื้นขาว → มีตาราง/ป้ายกำกับคู่กราฟเสมอ
// ธีมมืด: สีชุดเดียวกัน (hue/ลำดับเดิม) ปรับความสว่างให้เข้ากับพื้นมืด — ทุกสี ≥ 3:1 บน #18181b

import type { ResolvedTheme } from "./theme";

/** ช่องสีหมวดหมู่ 0–7 (ลำดับมีผลต่อการแยกสีสำหรับคนตาบอดสี — ห้ามสลับ) */
const CATEGORY: Record<ResolvedTheme, readonly string[]> = {
  //       น้ำเงิน    ส้ม        เขียวอมฟ้า  เหลือง     ชมพู       เขียว      ม่วง       แดง
  light: ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"],
  dark: ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"],
};

/** "ไม่ระบุหมวดหมู่" / "อื่นๆ" */
const NEUTRAL: Record<ResolvedTheme, string> = { light: "#a1a1aa", dark: "#8b8b93" };

/** สีโครงกราฟ (แกน เส้นกริด พื้นหลังกราฟ แถบ hover) — ข้อความแกนผ่าน 4.5:1 ทั้งสองธีม */
export const CHART_CHROME: Record<ResolvedTheme, { axisText: string; grid: string; surface: string; cursor: string }> = {
  light: { axisText: "#52525b", grid: "#e4e4e7", surface: "#ffffff", cursor: "#f4f4f5" },
  dark: { axisText: "#c4c4cc", grid: "#3f3f46", surface: "#18181b", cursor: "#27272a" },
};

export function categoryColor(slot: number | null, theme: ResolvedTheme = "light"): string {
  if (slot === null) return NEUTRAL[theme];
  const palette = CATEGORY[theme];
  return palette[slot % palette.length];
}

/** กราฟแท่งรายรับ vs รายจ่าย (คู่ที่แยกกันชัดที่สุดของ palette: ช่อง 0 และ 1) */
export function seriesColors(theme: ResolvedTheme = "light") {
  return { income: CATEGORY[theme][0], expense: CATEGORY[theme][1] };
}
