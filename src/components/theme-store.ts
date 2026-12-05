// store ธีมฝั่ง browser — import จาก client component เท่านั้น
// สคริปต์ใน <head> (THEME_INIT_SCRIPT) ตั้ง class ครั้งแรกก่อนวาดหน้า; store นี้ดูแลหลังจากนั้น:
//   เปลี่ยนตามที่ผู้ใช้เลือก, ตามระบบเมื่อเลือก "ตามระบบ", อัปเดต theme-color ของแถบ browser
// ไม่เกี่ยวกับ service worker / การแคช

import {
  parsePreference,
  resolveTheme,
  THEME_COLORS,
  THEME_STORAGE_KEY,
  type ResolvedTheme,
  type ThemePreference,
} from "@/lib/theme";

const DARK_QUERY = "(prefers-color-scheme: dark)";
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function readPreference(): ThemePreference {
  try {
    return parsePreference(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "system"; // localStorage ถูกปิด
  }
}

function currentResolved(): ResolvedTheme {
  return resolveTheme(readPreference(), window.matchMedia(DARK_QUERY).matches);
}

/** ตั้ง class + color-scheme บน <html> และสี theme-color ของแถบ browser */
function apply() {
  const theme = currentResolved();
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.classList.toggle("light", theme === "light");
  root.style.colorScheme = theme;
  // meta theme-color มี 2 ตัว (media light/dark) — ตั้งทั้งคู่ให้ตรงกับธีมที่ "ใช้จริง"
  // (กรณีเลือกมืดเองขณะระบบสว่าง media อย่างเดียวจะให้สีผิด)
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", THEME_COLORS[theme]));
}

if (typeof window !== "undefined") {
  // ระบบเปลี่ยนโหมด (เช่น ตั้งเวลามืดอัตโนมัติ) → ตามเฉพาะเมื่อเลือก "ตามระบบ"
  window.matchMedia(DARK_QUERY).addEventListener("change", () => {
    apply();
    notify();
  });
  // เปลี่ยนในอีกแท็บ → แท็บนี้ตามด้วย
  window.addEventListener("storage", (e) => {
    if (e.key === THEME_STORAGE_KEY) {
      apply();
      notify();
    }
  });
  // หลัง hydrate: ทำให้ theme-color ตรงกับธีมที่ใช้จริง (สคริปต์ใน <head> ตั้งแค่ class)
  apply();
}

export function setThemePreference(preference: ThemePreference) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // บันทึกไม่ได้ก็ยังเปลี่ยนธีมในหน้านี้ได้ (แค่ไม่จำค่า)
  }
  // ใส่ class ชั่วคราวให้สี background/ข้อความ/เส้นขอบเปลี่ยนนุ่มๆ (เฉพาะตอนผู้ใช้กดสลับเอง ไม่ใช่ตอนโหลดหน้า)
  const root = document.documentElement;
  root.classList.add("theme-anim");
  window.setTimeout(() => root.classList.remove("theme-anim"), 300);
  apply();
  notify();
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getPreferenceSnapshot = (): ThemePreference => readPreference();
export const getResolvedSnapshot = (): ResolvedTheme => currentResolved();

// ฝั่ง server ไม่รู้ค่าที่เลือก → ใช้ค่าเริ่มต้น (UI ที่ขึ้นกับค่านี้จะอัปเดตหลัง hydrate)
export const getServerPreference = (): ThemePreference => "system";
export const getServerResolved = (): ResolvedTheme => "light";
