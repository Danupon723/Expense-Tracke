// ลบหมวดหมู่: ตัวเลือกย้ายรายการ + ข้อความเตือน (pure — ทดสอบได้)

export type CategoryUsage = { transactions: number; recurring: number; budgets: number };

export const hasUsage = (u: CategoryUsage) => u.transactions + u.recurring > 0;

/** หมวดที่ย้ายรายการไปได้: ประเภทเดียวกัน ไม่ใช่ตัวมันเอง เรียงตามชื่อ */
export function moveTargets<C extends { id: string; name: string; type: string }>(categories: C[], from: C): C[] {
  return categories
    .filter((c) => c.id !== from.id && c.type === from.type)
    .sort((a, b) => a.name.localeCompare(b.name, "th"));
}

/** ข้อความอธิบายสิ่งที่ผูกกับหมวด เช่น "12 รายการ, 1 รายการประจำ" (ไม่มี = null) */
export function usageSummary(u: CategoryUsage): string | null {
  const parts = [
    u.transactions > 0 && `${u.transactions.toLocaleString("th-TH")} รายการ`,
    u.recurring > 0 && `${u.recurring.toLocaleString("th-TH")} รายการประจำ`,
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

/** คำเตือนเมื่อลบโดยไม่ย้าย / มีงบผูกอยู่ */
export function deleteWarnings(u: CategoryUsage, moving: boolean): string[] {
  const out: string[] = [];
  if (hasUsage(u) && !moving) out.push("รายการเหล่านี้จะไม่มีหมวดหมู่ (แสดงเป็น \"ไม่ระบุหมวดหมู่\") และกู้คืนหมวดเดิมไม่ได้");
  if (u.budgets > 0) out.push("งบประมาณของหมวดนี้จะถูกลบไปด้วย (งบไม่ถูกย้ายตามรายการ)");
  return out;
}
