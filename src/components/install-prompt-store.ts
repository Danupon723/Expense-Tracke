// store ของเหตุการณ์ติดตั้งแอป (ใช้ฝั่ง browser เท่านั้น — import จาก client component)
//
// ทำไมต้องแยกเป็นโมดูลที่โหลด "ทุกหน้า" (ผ่าน InstallPromptListener ใน root layout):
//   Chrome ส่ง beforeinstallprompt แค่ "ครั้งเดียวต่อการโหลดหน้าเต็ม" — บนมือถือผู้ใช้มักเข้าหน้า /login ก่อน
//   แล้วหลัง login จะเปลี่ยนไป /dashboard แบบ client-side (ไม่โหลดหน้าใหม่) → เหตุการณ์ไม่เกิดซ้ำ
//   ถ้าดักเฉพาะในหน้าที่มี navbar จะพลาดเสมอ ปุ่มจึงไม่ขึ้น
// ตัวแปรระดับโมดูลอยู่รอดข้ามการเปลี่ยนหน้าแบบ client-side จึงเก็บเหตุการณ์ไว้ให้ปุ่มใช้ภายหลังได้
// ไม่เกี่ยวกับ service worker / การแคช

import { installMode, isIosDevice, isStandaloneDisplay, type InstallMode } from "@/lib/install";

/** เหตุการณ์ของ Chrome/Edge (ยังไม่อยู่ใน lib.dom ของ TypeScript) */
export type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

const STANDALONE_QUERY = "(display-mode: standalone), (display-mode: fullscreen)";

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // ไม่ให้ browser แสดงแถบแนะนำเอง — ใช้ปุ่มของเราแทน
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    deferredPrompt = null;
    notify();
  });
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  const mql = window.matchMedia(STANDALONE_QUERY);
  mql.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    mql.removeEventListener("change", listener);
  };
}

export function getSnapshot(): InstallMode {
  const nav = navigator as Navigator & { standalone?: boolean };
  return installMode({
    standalone: isStandaloneDisplay(window.matchMedia(STANDALONE_QUERY).matches, nav.standalone),
    installed,
    canPrompt: deferredPrompt !== null,
    ios: isIosDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints),
  });
}

/** ฝั่ง server ไม่รู้ว่าเป็นอุปกรณ์อะไร → ซ่อนไว้ก่อน (ไม่เกิด hydration mismatch) */
export const getServerSnapshot = (): InstallMode => "hidden";

/** เรียกหน้าต่างติดตั้งของ browser (ใช้ได้ครั้งเดียวต่อเหตุการณ์) */
export async function promptInstall(): Promise<void> {
  const event = deferredPrompt;
  if (!event) return;
  try {
    await event.prompt();
    await event.userChoice; // ยอมรับ → appinstalled จะซ่อนปุ่มให้
  } finally {
    // prompt() ใช้ได้ครั้งเดียว — ทิ้งเหตุการณ์เดิม (browser จะส่งใหม่ถ้าติดตั้งได้อีก)
    deferredPrompt = null;
    notify();
  }
}
