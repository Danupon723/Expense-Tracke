import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { getSupabaseEnv } from "./env";

/**
 * หน้าที่เข้าได้โดยไม่ต้อง login
 * - /forgot-password: คนที่ลืมรหัสผ่านยัง login ไม่ได้
 * - /reset-password: มาจากลิงก์ในอีเมล (มี session ชั่วคราวจาก /auth/confirm) — หน้าเองตรวจ JWT
 *   และแสดง "ลิงก์หมดอายุ" ถ้าไม่มี session; ห้ามใส่ใน GUEST_ONLY เพราะตอนนั้นผู้ใช้ login อยู่
 */
const PUBLIC_PATHS = [
  "/login",
  "/signup",
  "/auth",
  "/offline",
  "/forgot-password",
  "/reset-password",
  // หน้าตรวจระบบดีไซน์: เปิดโดยไม่ต้อง login "เฉพาะ development" (production หน้านี้ตอบ 404 อยู่แล้ว)
  ...(process.env.NODE_ENV === "development" ? ["/style-guide"] : []),
];
/**
 * API: ไม่ redirect ไปหน้า login (ผู้เรียกเป็นโค้ด/ดาวน์โหลด ไม่ใช่คนดูหน้าเว็บ)
 * Route Handler ต้องตรวจสิทธิ์เองและตอบ 401 — proxy แค่ refresh session ให้
 */
const API_PATHS = ["/api"];
/** หน้าที่คน login แล้วไม่ต้องเห็น */
const GUEST_ONLY_PATHS = ["/login", "/signup"];

function matches(pathname: string, paths: string[]) {
  return paths.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * Refresh session ของ Supabase ทุก request และ redirect ตามสถานะ login
 * (เป็น optimistic check — หน้า/action ฝั่ง server ต้องตรวจสิทธิ์ซ้ำเสมอ)
 */
export async function updateSession(request: NextRequest) {
  const { url, key } = getSupabaseEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        // กัน CDN cache response ที่มี Set-Cookie ของ session
        Object.entries(headers).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // ห้ามมีโค้ดคั่นระหว่าง createServerClient กับ getClaims()
  // getClaims() ตรวจลายเซ็น JWT (และ refresh token ถ้าหมดอายุ)
  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  const redirectTo = (path: string, params?: Record<string, string>) => {
    const target = request.nextUrl.clone();
    target.pathname = path;
    target.search = new URLSearchParams(params).toString();
    const redirect = NextResponse.redirect(target);
    // ส่ง cookie ที่เพิ่ง refresh ต่อไปด้วย ไม่งั้น session จะหลุด
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  };

  if (matches(pathname, API_PATHS)) {
    return response;
  }

  if (!isLoggedIn && !matches(pathname, PUBLIC_PATHS)) {
    return redirectTo("/login", { next: pathname + search });
  }

  if (isLoggedIn && matches(pathname, GUEST_ONLY_PATHS)) {
    return redirectTo("/dashboard");
  }

  return response;
}
