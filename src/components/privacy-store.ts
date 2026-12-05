// store โหมดซ่อนยอดเงินฝั่ง browser — import จาก client component เท่านั้น
import { parseHidden, PRIVACY_STORAGE_KEY } from "@/lib/privacy";

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function read(): boolean {
  try {
    return parseHidden(localStorage.getItem(PRIVACY_STORAGE_KEY));
  } catch {
    return false;
  }
}

function apply(hidden: boolean) {
  if (hidden) document.documentElement.setAttribute("data-privacy", "on");
  else document.documentElement.removeAttribute("data-privacy");
}

if (typeof window !== "undefined") {
  // เปลี่ยนในอีกแท็บ → แท็บนี้ตามด้วย
  window.addEventListener("storage", (e) => {
    if (e.key === PRIVACY_STORAGE_KEY) {
      apply(read());
      notify();
    }
  });
}

export function setHidden(hidden: boolean) {
  try {
    localStorage.setItem(PRIVACY_STORAGE_KEY, hidden ? "1" : "0");
  } catch {
    // บันทึกไม่ได้ก็ยังซ่อนในหน้านี้ได้
  }
  apply(hidden);
  notify();
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getSnapshot = (): boolean => read();
export const getServerSnapshot = (): boolean => false;
