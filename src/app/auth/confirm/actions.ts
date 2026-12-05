"use server";

import { redirect } from "next/navigation";

import { parseRecoveryLink } from "@/lib/confirm-link";
import { createClient } from "@/lib/supabase/server";

const EXPIRED = "/forgot-password?error=link_expired";

/**
 * ยืนยันลิงก์ตั้งรหัสผ่านใหม่ — ทำเมื่อผู้ใช้กดปุ่มเท่านั้น (ไม่ใช่ตอนโหลดหน้า)
 * เพื่อไม่ให้ตัวสแกนลิงก์ของอีเมล/แอนตี้ไวรัสที่เปิด URL ล่วงหน้าใช้ token ทิ้งไปก่อน
 * ไม่ log token หรืออีเมล (log เฉพาะรหัส error)
 */
export async function confirmRecovery(formData: FormData) {
  const link = parseRecoveryLink({
    token_hash: formData.get("token_hash"),
    type: formData.get("type"),
    code: formData.get("code"),
    next: formData.get("next"),
  });
  if (!link) redirect(EXPIRED);

  const supabase = await createClient();
  const { error } =
    link.kind === "token"
      ? await supabase.auth.verifyOtp({ type: "recovery", token_hash: link.tokenHash })
      : await supabase.auth.exchangeCodeForSession(link.code);
  if (error) {
    console.error("[auth:confirm] recovery", error.code);
    redirect(EXPIRED);
  }

  redirect(link.next);
}
