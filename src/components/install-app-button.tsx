"use client";

import { useState, useSyncExternalStore } from "react";

import { Modal } from "@/components/modal";
import { installMode, isIosDevice, isStandaloneDisplay, type InstallMode } from "@/lib/install";

/** เหตุการณ์ของ Chrome/Edge (ยังไม่อยู่ใน lib.dom ของ TypeScript) */
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

// ---------------------------------------------------------------------------
// store ระดับโมดูล: ดัก beforeinstallprompt ตั้งแต่โหลดสคริปต์
// (เหตุการณ์มักเกิดเร็ว อาจเกิดก่อนที่ปุ่มจะ mount — ถ้ารอใน useEffect อาจพลาด)
// ไม่เกี่ยวกับ service worker / การแคชใดๆ
// ---------------------------------------------------------------------------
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

function subscribe(listener: () => void) {
  listeners.add(listener);
  const mql = window.matchMedia(STANDALONE_QUERY);
  mql.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    mql.removeEventListener("change", listener);
  };
}

function getSnapshot(): InstallMode {
  const nav = navigator as Navigator & { standalone?: boolean };
  return installMode({
    standalone: isStandaloneDisplay(window.matchMedia(STANDALONE_QUERY).matches, nav.standalone),
    installed,
    canPrompt: deferredPrompt !== null,
    ios: isIosDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints),
  });
}

/** ฝั่ง server ไม่รู้ว่าเป็นอุปกรณ์อะไร → ซ่อนไว้ก่อน (ไม่เกิด hydration mismatch) */
const getServerSnapshot = (): InstallMode => "hidden";

// ---------------------------------------------------------------------------

function DownloadIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14" />
    </svg>
  );
}

function ShareIcon() {
  // ไอคอนแชร์แบบเส้นทั่วไป (กล่อง + ลูกศรขึ้น) ที่วาดเอง
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="inline size-5 align-text-bottom" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 15V3m0 0L8 7m4-4l4 4" />
      <path d="M8 11H6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-2" />
    </svg>
  );
}

const buttonClass =
  "inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-700 px-3 text-sm font-medium text-emerald-800 transition hover:bg-emerald-50 disabled:opacity-60";

/** ปุ่ม "ติดตั้งแอป" — แสดงเฉพาะเมื่อติดตั้งได้และยังไม่ได้เปิดเป็นแอป */
export function InstallAppButton() {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [showIosHelp, setShowIosHelp] = useState(false);
  const [prompting, setPrompting] = useState(false);

  if (mode === "hidden") return null;

  async function handleInstall() {
    const event = deferredPrompt;
    if (!event) return;
    setPrompting(true);
    try {
      await event.prompt();
      await event.userChoice; // ยอมรับ → appinstalled จะซ่อนปุ่มให้
    } finally {
      // prompt() ใช้ได้ครั้งเดียว — ทิ้งเหตุการณ์เดิม (browser จะส่งใหม่ถ้าติดตั้งได้อีก)
      deferredPrompt = null;
      setPrompting(false);
      notify();
    }
  }

  if (mode === "prompt") {
    return (
      <button type="button" onClick={handleInstall} disabled={prompting} className={buttonClass}>
        <DownloadIcon />
        <span className="max-[379px]:sr-only">ติดตั้งแอป</span>
      </button>
    );
  }

  // mode === "ios"
  return (
    <>
      <button
        type="button"
        onClick={() => setShowIosHelp(true)}
        aria-haspopup="dialog"
        className={buttonClass}
      >
        <DownloadIcon />
        <span className="max-[379px]:sr-only">ติดตั้งแอป</span>
      </button>
      <Modal open={showIosHelp} title="ติดตั้งแอปบน iPhone / iPad" onClose={() => setShowIosHelp(false)}>
        <ol className="list-decimal space-y-2 pl-5 text-zinc-700">
          <li>
            กดปุ่มแชร์ <ShareIcon /> ที่แถบเครื่องมือของ Safari
          </li>
          <li>
            เลือก <strong className="text-zinc-900">“เพิ่มไปยังหน้าจอโฮม”</strong> แล้วกด “เพิ่ม”
          </li>
        </ol>
        <p className="mt-3 text-sm text-zinc-500">ไอคอน ฿ จะอยู่บนหน้าจอโฮม เปิดแล้วใช้งานแบบเต็มจอเหมือนแอป</p>
        <button
          type="button"
          onClick={() => setShowIosHelp(false)}
          className="mt-5 w-full rounded-lg bg-emerald-700 px-4 py-2.5 font-medium text-white transition hover:bg-emerald-800"
        >
          เข้าใจแล้ว
        </button>
      </Modal>
    </>
  );
}
