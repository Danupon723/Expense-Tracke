// ธีม สว่าง / มืด / ตามระบบ — logic ล้วน (ทดสอบได้) + สคริปต์ที่ฝังใน <head>

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "theme";
export const THEME_PREFERENCES: ThemePreference[] = ["light", "dark", "system"];

/** สี theme-color ของแถบ browser/แถบสถานะ — ตรงกับสีพื้น navbar ในแต่ละธีม */
export const THEME_COLORS: Record<ResolvedTheme, string> = { light: "#ffffff", dark: "#1a1a26" };

/** ค่าที่อ่านจาก localStorage อาจเป็นอะไรก็ได้ → ไม่รู้จัก = ตามระบบ (ค่าเริ่มต้น) */
export function parsePreference(value: unknown): ThemePreference {
  return value === "light" || value === "dark" || value === "system" ? value : "system";
}

export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): ResolvedTheme {
  if (preference === "system") return systemPrefersDark ? "dark" : "light";
  return preference;
}

/**
 * สคริปต์สั้นๆ ที่รันใน <head> "ก่อน" เนื้อหาถูกวาด → ตั้ง class บน <html> กันหน้าจอกะพริบสว่าง
 * ต้องเป็นโค้ดล้วน ไม่พึ่งโมดูลอื่น (ฝังเป็นสตริงใน HTML) และไม่ throw แม้ localStorage ถูกปิด
 * ตรรกะต้องตรงกับ parsePreference/resolveTheme ด้านบน (มี test ตรวจ)
 */
export const THEME_INIT_SCRIPT = `(function(){try{var p=null;try{p=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)})}catch(e){}if(p!=="light"&&p!=="dark")p="system";var d=p==="dark"||(p==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.remove(d?"light":"dark");r.classList.add(d?"dark":"light");r.style.colorScheme=d?"dark":"light"}catch(e){}})();`;
