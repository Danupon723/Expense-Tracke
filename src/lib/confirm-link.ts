// อ่านพารามิเตอร์ของลิงก์ตั้งรหัสผ่านใหม่ที่หน้า /auth/confirm (pure — ทดสอบได้)
import { safeNextPath } from "./safe-redirect";

export const RECOVERY_NEXT = "/reset-password";

export type RecoveryLink =
  | { kind: "token"; tokenHash: string; next: string }
  | { kind: "code"; code: string; next: string };

/** token/code ของ Supabase เป็นตัวอักษร ตัวเลข _ - เท่านั้น */
const TOKEN_RE = /^[A-Za-z0-9_-]{8,256}$/;

const first = (v: unknown) => (Array.isArray(v) ? v[0] : v);
const str = (v: unknown) => (typeof v === "string" ? v : "");

/**
 * รับเฉพาะลิงก์ "recovery":
 * - แบบ token hash: ?token_hash=…&type=recovery (type อื่น → ไม่รับ)
 * - แบบ PKCE: ?code=…&next=/reset-password (ใช้ได้ระหว่างที่ยังไม่ได้แก้ template อีเมล)
 * ค่าที่ไม่ผ่าน → null; next ผ่าน safeNextPath เสมอ (กัน open redirect)
 */
export function parseRecoveryLink(params: Record<string, unknown>): RecoveryLink | null {
  const next = safeNextPath(first(params.next), RECOVERY_NEXT);
  const tokenHash = str(first(params.token_hash));
  const type = str(first(params.type));
  if (tokenHash) {
    return type === "recovery" && TOKEN_RE.test(tokenHash) ? { kind: "token", tokenHash, next } : null;
  }
  const code = str(first(params.code));
  if (code && TOKEN_RE.test(code) && next === RECOVERY_NEXT) return { kind: "code", code, next };
  return null;
}
