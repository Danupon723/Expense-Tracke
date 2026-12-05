"use server";

import { redirect } from "next/navigation";

import { getUser } from "@/lib/auth";
import { toThaiAuthError } from "@/lib/auth-errors";
import { requestOrigin } from "@/lib/request-origin";
import { HOME_PATH, safeNextPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors, forgotPasswordSchema, resetPasswordSchema } from "@/lib/validation/account";

import { MIN_PASSWORD_LENGTH, type AuthFormState } from "./auth-types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readCredentials(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  return { email, password };
}

export async function login(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { email, password } = readCredentials(formData);

  const fieldErrors: AuthFormState["fieldErrors"] = {};
  if (!email) fieldErrors.email = "กรุณากรอกอีเมล";
  else if (!EMAIL_RE.test(email)) fieldErrors.email = "รูปแบบอีเมลไม่ถูกต้อง";
  if (!password) fieldErrors.password = "กรุณากรอกรหัสผ่าน";
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: toThaiAuthError(error), email };

  redirect(safeNextPath(formData.get("next")));
}

export async function signup(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { email, password } = readCredentials(formData);
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  const fieldErrors: AuthFormState["fieldErrors"] = {};
  if (!email) fieldErrors.email = "กรุณากรอกอีเมล";
  else if (!EMAIL_RE.test(email)) fieldErrors.email = "รูปแบบอีเมลไม่ถูกต้อง";
  if (!password) fieldErrors.password = "กรุณากรอกรหัสผ่าน";
  else if (password.length < MIN_PASSWORD_LENGTH)
    fieldErrors.password = `รหัสผ่านต้องมีอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร`;
  if (!confirmPassword) fieldErrors.confirmPassword = "กรุณายืนยันรหัสผ่าน";
  else if (password && confirmPassword !== password)
    fieldErrors.confirmPassword = "รหัสผ่านทั้งสองช่องไม่ตรงกัน";
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, email };

  const origin = await requestOrigin();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });
  if (error) return { error: toThaiAuthError(error), email };

  // ถ้าโปรเจกต์ปิด "Confirm email" จะได้ session ทันที
  if (data.session) redirect(HOME_PATH);

  return {
    success: `สมัครสำเร็จ! เราส่งลิงก์ยืนยันไปที่ ${email} แล้ว กรุณาเปิดอีเมลและกดลิงก์เพื่อเริ่มใช้งาน`,
    email,
  };
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

// ---------------------------------------------------------------------------
// ลืมรหัสผ่าน
// ---------------------------------------------------------------------------

/** ข้อความเดียวกันเสมอ ไม่ว่าอีเมลมีในระบบหรือไม่ (กัน user enumeration) */
const FORGOT_PASSWORD_MESSAGE =
  "ถ้าอีเมลนี้มีบัญชีอยู่ในระบบ เราได้ส่งลิงก์ตั้งรหัสผ่านใหม่ไปให้แล้ว กรุณาตรวจกล่องจดหมาย (รวมถึงโฟลเดอร์สแปม) ลิงก์ใช้ได้ภายในเวลาจำกัด";

export async function forgotPassword(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  // รูปแบบอีเมลผิด ไม่ได้บอกอะไรเรื่องการมีบัญชี จึงแจ้งได้ตามปกติ
  if (!parsed.success) {
    return { fieldErrors: fieldErrors<"email">(parsed.error), email: String(formData.get("email") ?? "") };
  }

  const origin = await requestOrigin();
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    // ลิงก์ในอีเมล → /auth/confirm (หน้ามีปุ่ม กดแล้วจึงยืนยัน token เป็น session ชั่วคราว) → /reset-password
    redirectTo: `${origin}/auth/confirm?next=/reset-password`,
  });
  // ไม่บอกผลจริง (แม้แต่ error เช่น rate limit) เพื่อไม่ให้เดาได้ว่าอีเมลไหนมีบัญชี — log ไว้ดูฝั่ง server
  if (error) console.error("[auth:forgot-password]", error.code, error.message);

  return { success: FORGOT_PASSWORD_MESSAGE, email: parsed.data.email };
}

/** ตั้งรหัสผ่านใหม่ — ต้องมี session จากลิงก์ในอีเมล (ตรวจ JWT ฝั่ง server) */
export async function resetPassword(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const user = await getUser();
  if (!user) {
    return { error: "ลิงก์ตั้งรหัสผ่านหมดอายุหรือใช้ไปแล้ว กรุณาขอลิงก์ใหม่จากหน้า “ลืมรหัสผ่าน”" };
  }

  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors<"password" | "confirmPassword">(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: toThaiAuthError(error) };

  // ออกจากระบบอุปกรณ์อื่นทั้งหมด (เผื่อรหัสเดิมรั่ว) — อุปกรณ์นี้ยัง login อยู่
  const { error: othersError } = await supabase.auth.signOut({ scope: "others" });
  if (othersError) console.error("[auth:reset-password] sign out others", othersError.code, othersError.message);

  return { success: "ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว อุปกรณ์อื่นที่เคยเข้าสู่ระบบไว้ถูกออกจากระบบแล้ว กำลังพาไปหน้าแดชบอร์ด..." };
}
