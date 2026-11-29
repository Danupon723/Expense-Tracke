"use client";

// โหลด store ติดตั้งแอปในทุกหน้า (วางใน root layout) เพื่อดัก beforeinstallprompt
// ตั้งแต่หน้าแรกที่เปิด เช่น /login — ดูเหตุผลใน install-prompt-store.ts
import "./install-prompt-store";

export function InstallPromptListener() {
  return null;
}
