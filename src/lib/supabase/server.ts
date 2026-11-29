import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { getSupabaseEnv } from "./env";

/**
 * Supabase client สำหรับ Server Components, Server Actions และ Route Handlers
 * สร้างใหม่ทุก request — ห้ามเก็บไว้ในตัวแปร global
 */
export async function createClient() {
  // await cookies() ก่อน — ให้ Next.js รู้ว่าเป็น runtime data และไม่ prerender ตอน build
  const cookieStore = await cookies();
  const { url, key } = getSupabaseEnv();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // ถูกเรียกจาก Server Component ซึ่งเขียน cookie ไม่ได้ —
          // ไม่เป็นไร เพราะ proxy.ts refresh session ให้อยู่แล้ว
        }
      },
    },
  });
}
