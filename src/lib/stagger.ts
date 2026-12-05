import type { CSSProperties } from "react";

/** จำนวนใบสูงสุดที่ทยอยแสดง — ใบหลังจากนั้นแสดงพร้อมใบที่ 10 (ไม่ให้รอนานในรายการยาว) */
export const STAGGER_MAX = 10;

/** ค่า CSS variable --i ของ utility `stagger` (หน่วง 40ms ต่อใบ) */
export function staggerIndex(i: number): number {
  return Math.max(0, Math.min(Math.floor(i), STAGGER_MAX - 1));
}

export function staggerStyle(i: number): CSSProperties {
  return { "--i": staggerIndex(i) } as CSSProperties;
}
