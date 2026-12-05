"use server";

import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { toThaiAuthError } from "@/lib/auth-errors";
import { requestOrigin } from "@/lib/request-origin";
import { createClient } from "@/lib/supabase/server";
import {
  changeEmailSchema,
  changePasswordSchema,
  confirmEmailMatches,
  deleteAccountSchema,
  fieldErrors,
} from "@/lib/validation/account";

import type { AccountFormState } from "./account-types";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/**
 * ยืนยันว่าเป็นเจ้าของบัญชีจริง ด้วยการตรวจรหัสผ่านกับ Supabase Auth
 * (ใช้ก่อนเปลี่ยนรหัสผ่าน/ลบบัญชี — กันกรณีมีคนอื่นใช้เครื่องที่ login ค้างไว้)
 */
async function verifyPassword(
  supabase: Supabase,
  email: string | null,
  password: string,
  field: string,
): Promise<AccountFormState | null> {
  if (!email) return { error: "ไม่พบอีเมลของบัญชี กรุณาเข้าสู่ระบบใหม่" };
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (!error) return null;
  if (error.code === "invalid_credentials") return { fieldErrors: { [field]: "รหัสผ่านไม่ถูกต้อง" } };
  return { error: toThaiAuthError(error) };
}

export async function changePassword(
  _prev: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  const user = await requireUser();
  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const invalid = await verifyPassword(supabase, user.email, parsed.data.currentPassword, "currentPassword");
  if (invalid) return invalid;

  const { error } = await supabase.auth.updateUser({ password: parsed.data.newPassword });
  if (error) return { error: toThaiAuthError(error) };

  // ออกจากระบบอุปกรณ์อื่นทั้งหมด — อุปกรณ์นี้ยัง login อยู่
  const { error: othersError } = await supabase.auth.signOut({ scope: "others" });
  if (othersError) console.error("[account:change-password] sign out others", othersError.code, othersError.message);

  return { success: "เปลี่ยนรหัสผ่านเรียบร้อยแล้ว อุปกรณ์อื่นที่เคยเข้าสู่ระบบไว้จะถูกออกจากระบบ" };
}

export async function changeEmail(
  _prev: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  const user = await requireUser();
  const parsed = changeEmailSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  if (user.email && parsed.data.email === user.email.toLowerCase()) {
    return { fieldErrors: { email: "อีเมลใหม่ต้องไม่ซ้ำกับอีเมลปัจจุบัน" } };
  }

  const origin = await requestOrigin();
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser(
    { email: parsed.data.email },
    { emailRedirectTo: `${origin}/auth/callback?next=/account` },
  );
  if (error) return { error: toThaiAuthError(error) };

  return {
    success:
      `เราส่งลิงก์ยืนยันไปที่ ${parsed.data.email} แล้ว — อีเมลจะยังไม่เปลี่ยนจนกว่าคุณจะกดลิงก์ยืนยัน ` +
      "(ถ้าเปิดการยืนยันแบบปลอดภัยไว้ ระบบจะส่งลิงก์ไปที่อีเมลเดิมด้วย ต้องกดยืนยันทั้งสองอีเมล)",
  };
}

/**
 * ลบบัญชีถาวร: ต้องพิมพ์อีเมลของตัวเองให้ตรง + รหัสผ่านถูกต้อง
 * ลบผ่าน rpc delete_my_account() (ลบเฉพาะ auth.uid() ของ session นี้ — ไม่ส่ง id ใดๆ)
 * ไม่ใช้ service role key
 */
export async function deleteAccount(
  _prev: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  const user = await requireUser();
  const parsed = deleteAccountSchema.safeParse({
    confirmEmail: formData.get("confirmEmail"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  if (!confirmEmailMatches(parsed.data.confirmEmail, user.email)) {
    return { fieldErrors: { confirmEmail: "อีเมลที่พิมพ์ไม่ตรงกับอีเมลของบัญชีนี้" } };
  }

  const supabase = await createClient();
  const invalid = await verifyPassword(supabase, user.email, parsed.data.password, "password");
  if (invalid) return invalid;

  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    console.error("[account:delete]", error.code, error.message);
    return { error: "ลบบัญชีไม่สำเร็จ ข้อมูลของคุณยังอยู่ครบ กรุณาลองใหม่อีกครั้ง" };
  }

  // ผู้ใช้ถูกลบแล้ว — JWT เดิมยังไม่หมดอายุ จึงต้องล้าง session/cookie ทันที
  // scope "local": auth-js ลบ session ในเครื่อง "ก่อน" ยิงคำขอ จึงไม่ขึ้นกับผลจาก server
  // (server อาจตอบ 403 user_not_found เพราะไม่มีผู้ใช้แล้ว; session ในอุปกรณ์อื่นถูกลบไปพร้อม auth.users)
  const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
  if (signOutError) console.error("[account:delete] sign out", signOutError.code, signOutError.message);

  redirect("/login?notice=account-deleted");
}
