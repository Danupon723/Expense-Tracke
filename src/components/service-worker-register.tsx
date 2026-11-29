"use client";

import { useEffect } from "react";

/**
 * ลงทะเบียน /sw.js เฉพาะ production
 * ตอน npm run dev: ไม่ลงทะเบียน และถอน SW ที่อาจค้างจากการทดสอบ production บน localhost
 * (กันไฟล์ใน /_next/static ถูกแคชแล้วรบกวน hot reload)
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
      return;
    }

    navigator.serviceWorker
      // updateViaCache: "none" → browser ตรวจ sw.js ใหม่จากเซิร์ฟเวอร์เสมอ (ไม่ใช้ HTTP cache)
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((error) => console.error("[sw] register failed", error));
  }, []);

  return null;
}
