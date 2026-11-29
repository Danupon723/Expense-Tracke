import "server-only";

import { headers } from "next/headers";

/** origin ของเว็บ (เช่น https://app.example.com) สำหรับสร้างลิงก์ในอีเมลของ Supabase Auth */
export async function requestOrigin(): Promise<string> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return host ? `${proto}://${host}` : "http://localhost:3000";
}
