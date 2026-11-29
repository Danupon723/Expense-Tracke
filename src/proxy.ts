import type { NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // ทุก path ยกเว้นไฟล์ที่ต้องเข้าได้โดยไม่ login และไม่มีข้อมูลผู้ใช้:
    //   ไฟล์ static/รูปภาพ, PWA (sw.js, manifest, ไอคอน) และหน้า /offline
    // (ต้องเป็น string literal — Next อ่าน matcher แบบ static ตอน build)
    "/((?!_next/static|_next/image|favicon\\.ico|sw\\.js$|manifest\\.webmanifest$|icons/|offline$|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
