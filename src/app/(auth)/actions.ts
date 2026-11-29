"use server";

import type { AuthError } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import { MIN_PASSWORD_LENGTH, type AuthFormState } from "./auth-types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** แปลง error ของ Supabase เป็นข้อความภาษาไทยที่ผู้ใช้เข้าใจ */
function toThaiMessage(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
      return "อีเมลหรือรหัสผ่านไม่ถูกต้อง";
    case "email_not_confirmed":
      return "ยังไม่ได้ยืนยันอีเมล กรุณากดลิงก์ยืนยันในอีเมลที่เราส่งไปก่อน";
    case "user_already_exists":
    case "email_exists":
      return "อีเมลนี้ถูกใช้สมัครแล้ว ลองเข้าสู่ระบบแทน";
    case "weak_password":
      return "รหัสผ่านไม่ปลอดภัยพอ ลองใช้รหัสที่ยาวขึ้นและผสมตัวอักษรกับตัวเลข";
    case "email_address_invalid":
      return "อีเมลนี้ใช้ไม่ได้ กรุณาใช้อีเมลอื่น";
    case "over_email_send_rate_limit":
      return "ส่งอีเมลบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่";
    case "over_request_rate_limit":
      return "ทำรายการบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่";
    case "signup_disabled":
      return "ขณะนี้ปิดรับสมัครสมาชิกใหม่";
    default:
      console.error("[auth]", error.code, error.message);
      return "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง";
  }
}

/** รับเฉพาะ path ภายในเว็บ กัน open redirect (เช่น //evil.com) */
const HOME = "/dashboard";

function safeNextPath(value: FormDataEntryValue | null): string {
  if (typeof value !== "string") return HOME;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return HOME;
  }
  return value === "/" ? HOME : value;
}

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
  if (error) return { error: toThaiMessage(error), email };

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

  const origin = (await headers()).get("origin") ?? "http://localhost:3000";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/confirm` },
  });
  if (error) return { error: toThaiMessage(error), email };

  // ถ้าโปรเจกต์ปิด "Confirm email" จะได้ session ทันที
  if (data.session) redirect(HOME);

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
