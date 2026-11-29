import { z } from "zod";

// schema ของฟอร์มบัญชีผู้ใช้ — ตรวจฝั่ง server ใน Server Actions (ข้อความภาษาไทย)

export const MIN_PASSWORD_LENGTH = 8;
/** bcrypt ของ Supabase Auth ใช้ได้สูงสุด 72 ไบต์ */
export const MAX_PASSWORD_BYTES = 72;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const str = (v: unknown) => (typeof v === "string" ? v : "");

export const emailSchema = z.preprocess(
  (v) => str(v).trim().toLowerCase(),
  z
    .string()
    .min(1, { error: "กรุณากรอกอีเมล" })
    .max(254, { error: "อีเมลยาวเกินไป" })
    .regex(EMAIL_RE, { error: "รูปแบบอีเมลไม่ถูกต้อง" }),
);

/** รหัสผ่านใหม่: ยาว 8+ ตัว (ไม่เกิน 72 ไบต์) มีทั้งตัวอักษรและตัวเลข */
export const newPasswordSchema = z.preprocess(
  str,
  z
    .string()
    .min(1, { error: "กรุณากรอกรหัสผ่านใหม่" })
    .min(MIN_PASSWORD_LENGTH, { error: `รหัสผ่านต้องมีอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร` })
    .refine((v) => new TextEncoder().encode(v).length <= MAX_PASSWORD_BYTES, { error: "รหัสผ่านยาวเกินไป" })
    .refine((v) => /\p{L}/u.test(v) && /\d/.test(v), { error: "รหัสผ่านต้องมีทั้งตัวอักษรและตัวเลข" })
    .refine((v) => v.trim().length === v.length, { error: "รหัสผ่านต้องไม่ขึ้นต้นหรือลงท้ายด้วยช่องว่าง" }),
);

const requiredPassword = (message: string) => z.preprocess(str, z.string().min(1, { error: message }));

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z
  .object({
    password: newPasswordSchema,
    confirmPassword: requiredPassword("กรุณายืนยันรหัสผ่าน"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    error: "รหัสผ่านทั้งสองช่องไม่ตรงกัน",
    path: ["confirmPassword"],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: requiredPassword("กรุณากรอกรหัสผ่านปัจจุบัน"),
    newPassword: newPasswordSchema,
    confirmPassword: requiredPassword("กรุณายืนยันรหัสผ่านใหม่"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    error: "รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน",
    path: ["confirmPassword"],
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    error: "รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านปัจจุบัน",
    path: ["newPassword"],
  });

export const changeEmailSchema = z.object({ email: emailSchema });

/** ลบบัญชี: ต้องพิมพ์อีเมลของตัวเองให้ตรง (ตรวจใน action) + รหัสผ่าน */
export const deleteAccountSchema = z.object({
  confirmEmail: z.preprocess((v) => str(v).trim().toLowerCase(), z.string().min(1, { error: "กรุณาพิมพ์อีเมลของคุณเพื่อยืนยัน" })),
  password: requiredPassword("กรุณากรอกรหัสผ่านเพื่อยืนยัน"),
});

/** อีเมลที่พิมพ์ยืนยันตรงกับอีเมลบัญชีหรือไม่ (ไม่สนตัวพิมพ์เล็ก/ใหญ่และช่องว่างหัวท้าย) */
export function confirmEmailMatches(typed: string, accountEmail: string | null): boolean {
  return Boolean(accountEmail) && typed.trim().toLowerCase() === accountEmail!.trim().toLowerCase();
}

/** แปลง error ของ zod เป็น { field: ข้อความแรก } */
export function fieldErrors<F extends string>(error: z.ZodError): Partial<Record<F, string>> {
  const out: Partial<Record<F, string>> = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as F | undefined;
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}
