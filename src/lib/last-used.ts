// จำประเภทและหมวดล่าสุดที่ใช้ตอนเพิ่มรายการ (เก็บในเครื่องผู้ใช้ — localStorage)
// pure: อ่าน/ตรวจค่า — การเรียก localStorage อยู่ฝั่ง component

export const LAST_USED_KEY = "expense-tracker:last-transaction";

export type LastUsed = { type: "income" | "expense"; categoryId: string | null };

/** แปลงข้อความที่เก็บไว้ → ค่า (ผิดรูปแบบ/ถูกแก้เอง → null ไม่ throw) */
export function parseLastUsed(raw: string | null): LastUsed | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<LastUsed> | null;
    if (!v || (v.type !== "income" && v.type !== "expense")) return null;
    return { type: v.type, categoryId: typeof v.categoryId === "string" ? v.categoryId : null };
  } catch {
    return null;
  }
}

export const serializeLastUsed = (v: LastUsed) => JSON.stringify(v);

/** ใช้ค่าที่จำไว้เป็นค่าเริ่มต้น — ทิ้งหมวดที่ถูกลบไปแล้วหรือเป็นของอีกประเภท */
export function resolveLastUsed(
  last: LastUsed | null,
  categories: { id: string; type: "income" | "expense" }[],
): LastUsed {
  if (!last) return { type: "expense", categoryId: null };
  const ok = last.categoryId && categories.some((c) => c.id === last.categoryId && c.type === last.type);
  return { type: last.type, categoryId: ok ? last.categoryId : null };
}
