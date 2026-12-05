import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { HOME_PATH, safeNextPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";

/**
 * ปลายทางของลิงก์ในอีเมลจาก Supabase Auth: ยืนยันสมัคร, ยืนยันเปลี่ยนอีเมล
 * (ลิงก์ตั้งรหัสผ่านใหม่ไปที่หน้า /auth/confirm ซึ่งต้องกดปุ่มก่อนจึงยืนยัน token — กันตัวสแกนลิงก์ของอีเมลใช้ token ทิ้ง)
 * รองรับทั้งแบบ PKCE (?code=...) และแบบ token hash (?token_hash=...&type=...)
 * ?next=/path → ไปหน้านั้นหลังสำเร็จ (รับเฉพาะ path ภายในเว็บ กัน open redirect)
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNextPath(searchParams.get("next"), HOME_PATH);
  // ลิงก์รีเซ็ตรหัสผ่านมี type=recovery (แบบ token hash) หรือ next=/reset-password (แบบ PKCE)
  const isRecovery = type === "recovery" || next === "/reset-password";

  const supabase = await createClient();
  let ok = false;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) console.error("[auth:callback] exchange", error.code);
    ok = !error;
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (error) console.error("[auth:callback] verifyOtp", error.code);
    ok = !error;
  }

  const target = request.nextUrl.clone();
  target.search = "";
  if (ok) {
    const dest = new URL(isRecovery ? "/reset-password" : next, request.nextUrl.origin);
    target.pathname = dest.pathname;
    target.search = dest.search;
  } else if (isRecovery) {
    target.pathname = "/forgot-password";
    target.searchParams.set("error", "link_expired");
  } else {
    target.pathname = "/login";
    target.searchParams.set("error", "confirm_failed");
  }
  return NextResponse.redirect(target);
}
