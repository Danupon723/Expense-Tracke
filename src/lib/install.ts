// logic ตัดสินว่าจะแสดงปุ่ม "ติดตั้งแอป" แบบไหน — pure function (ทดสอบได้ ไม่แตะ DOM)

export type InstallMode =
  /** ไม่แสดงปุ่ม: ติดตั้ง/เปิดเป็นแอปอยู่แล้ว หรือ browser ไม่รองรับ */
  | "hidden"
  /** Chrome/Edge/Android: มี beforeinstallprompt → กดแล้วเรียก prompt() */
  | "prompt"
  /** iPhone/iPad: ไม่มี beforeinstallprompt → แสดงคำแนะนำ "แชร์ → เพิ่มไปยังหน้าจอโฮม" */
  | "ios";

/**
 * iPhone / iPod / iPad
 * iPadOS 13+ แจ้งตัวเป็น "MacIntel" แบบ desktop → แยกจาก Mac จริงด้วยจอสัมผัส (maxTouchPoints > 1)
 */
export function isIosDevice(userAgent: string, platform: string, maxTouchPoints: number): boolean {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return true;
  return platform === "MacIntel" && maxTouchPoints > 1;
}

/** เปิดในโหมดแอปแล้ว: display-mode standalone/fullscreen (มาตรฐาน) หรือ navigator.standalone (iOS) */
export function isStandaloneDisplay(displayModeStandalone: boolean, navigatorStandalone: boolean | undefined): boolean {
  return displayModeStandalone || navigatorStandalone === true;
}

export function installMode(state: {
  standalone: boolean;
  installed: boolean;
  canPrompt: boolean;
  ios: boolean;
}): InstallMode {
  if (state.standalone || state.installed) return "hidden";
  if (state.canPrompt) return "prompt";
  if (state.ios) return "ios";
  return "hidden";
}
