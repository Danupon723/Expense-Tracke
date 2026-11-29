import type { AuthError } from "@supabase/supabase-js";

/** แปลง error ของ Supabase Auth เป็นข้อความภาษาไทยที่ผู้ใช้เข้าใจ (log รายละเอียดฝั่ง server) */
export function toThaiAuthError(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
      return "อีเมลหรือรหัสผ่านไม่ถูกต้อง";
    case "email_not_confirmed":
      return "ยังไม่ได้ยืนยันอีเมล กรุณากดลิงก์ยืนยันในอีเมลที่เราส่งไปก่อน";
    case "user_already_exists":
    case "email_exists":
      return "อีเมลนี้ถูกใช้แล้ว กรุณาใช้อีเมลอื่น";
    case "same_password":
      return "รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม";
    case "weak_password":
      return "รหัสผ่านไม่ปลอดภัยพอ ลองใช้รหัสที่ยาวขึ้นและผสมตัวอักษรกับตัวเลข";
    case "email_address_invalid":
      return "อีเมลนี้ใช้ไม่ได้ กรุณาใช้อีเมลอื่น";
    case "over_email_send_rate_limit":
      return "ส่งอีเมลบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่";
    case "over_request_rate_limit":
      return "ทำรายการบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่";
    case "reauthentication_needed":
    case "session_expired":
    case "session_not_found":
      return "เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่แล้วลองอีกครั้ง";
    case "signup_disabled":
      return "ขณะนี้ปิดรับสมัครสมาชิกใหม่";
    default:
      console.error("[auth]", error.code, error.message);
      return "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง";
  }
}
