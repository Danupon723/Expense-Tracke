export const HOME_PATH = "/dashboard";

/**
 * รับเฉพาะ path ภายในเว็บ กัน open redirect (เช่น //evil.com, /\evil.com, https://evil.com)
 * ค่าที่ใช้ไม่ได้ → fallback (ค่าเริ่มต้น /dashboard)
 */
export function safeNextPath(value: unknown, fallback = HOME_PATH): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  // ตัวอักษรควบคุม/ขึ้นบรรทัดใหม่ใน path ไม่ควรมี
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback;
  return value === "/" ? fallback : value;
}
