import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

export type AuthUser = { id: string; email: string | null };

/**
 * ตรวจสิทธิ์ฝั่ง server ด้วยการ "ยืนยัน JWT" ผ่าน getClaims()
 * (ตรวจลายเซ็นกับ JWKS ของโปรเจกต์ หรือถาม Auth server ถ้าใช้ legacy secret)
 * ห้ามใช้ getSession() ตัดสินสิทธิ์ เพราะมันแค่อ่าน cookie ไม่ได้ verify
 */
// cache(): เรียกหลายที่ใน request เดียว (navbar + หน้า) ตรวจ JWT แค่ครั้งเดียว
export const getUser = cache(async function getUser(): Promise<AuthUser | null> {
  // ตรวจสิทธิ์ต้องทำตอนมี request จริงเท่านั้น: Partial Prefetching จะ prerender ล่วงหน้า
  // แต่ getClaims() เรียก Date.now() เช็กวันหมดอายุ token → Next เตือน "unstable value Date.now()"
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;

  return {
    id: data.claims.sub,
    email: typeof data.claims.email === "string" ? data.claims.email : null,
  };
});

/** ใช้ในหน้า/Server Action ที่ต้อง login — ถ้าไม่ผ่านจะ redirect ไป /login */
export async function requireUser(): Promise<AuthUser> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}
