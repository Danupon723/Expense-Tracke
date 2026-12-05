// หา origin ของเว็บสำหรับสร้างลิงก์ในอีเมล (pure — ทดสอบได้)

/** รับเฉพาะ http(s) แล้วคืนเฉพาะ origin (ตัด path/query/ท้าย "/") — ค่าที่ใช้ไม่ได้ → null */
export function normalizeOrigin(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const u = new URL(value.trim());
    return u.protocol === "http:" || u.protocol === "https:" ? u.origin : null;
  } catch {
    return null;
  }
}

/**
 * ลำดับความสำคัญ: NEXT_PUBLIC_SITE_URL → header Origin → Host (+ x-forwarded-*) → localhost
 * ตั้ง NEXT_PUBLIC_SITE_URL ใน production เสมอ: header Host/Origin ปลอมได้ ซึ่งอาจทำให้ลิงก์รีเซ็ตรหัสผ่านในอีเมลชี้ไปเว็บอื่น
 */
export function resolveOrigin(input: {
  siteUrl?: string | null;
  origin?: string | null;
  host?: string | null;
  forwardedHost?: string | null;
  forwardedProto?: string | null;
}): string {
  const fromEnv = normalizeOrigin(input.siteUrl);
  if (fromEnv) return fromEnv;
  const fromOrigin = normalizeOrigin(input.origin);
  if (fromOrigin) return fromOrigin;
  const host = input.forwardedHost ?? input.host;
  const proto = input.forwardedProto === "http" || input.forwardedProto === "https" ? input.forwardedProto : "https";
  return normalizeOrigin(host ? `${proto}://${host}` : null) ?? "http://localhost:3000";
}
