import "server-only";

import { headers } from "next/headers";

import { resolveOrigin } from "./origin";

/**
 * origin ของเว็บ (เช่น https://app.example.com) สำหรับสร้างลิงก์ในอีเมลของ Supabase Auth
 * ใช้ NEXT_PUBLIC_SITE_URL ก่อน (แนะนำให้ตั้งใน production) แล้วค่อยอ่านจาก header ของ request
 */
export async function requestOrigin(): Promise<string> {
  const h = await headers();
  return resolveOrigin({
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
    origin: h.get("origin"),
    host: h.get("host"),
    forwardedHost: h.get("x-forwarded-host"),
    forwardedProto: h.get("x-forwarded-proto"),
  });
}
