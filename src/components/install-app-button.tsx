"use client";

import { useState, useSyncExternalStore } from "react";

import { getServerSnapshot, getSnapshot, promptInstall, subscribe } from "@/components/install-prompt-store";
import { Modal } from "@/components/modal";
import { Button, buttonClass } from "@/components/ui/button";
import { DownloadIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

// เหตุการณ์ beforeinstallprompt ถูกดักไว้ตั้งแต่หน้าแรก (เช่น /login) โดย InstallPromptListener ใน root layout
// แล้วเก็บใน install-prompt-store → ปุ่มนี้แค่อ่านสถานะ ไม่ได้ดักเอง

function ShareIcon() {
  // ไอคอนแชร์แบบเส้นทั่วไป (กล่อง + ลูกศรขึ้น) ที่วาดเอง
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="inline size-5 align-text-bottom" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 15V3m0 0L8 7m4-4l4 4" />
      <path d="M8 11H6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-2" />
    </svg>
  );
}

/** ปุ่ม "ติดตั้งแอป" — แสดงเฉพาะเมื่อติดตั้งได้และยังไม่ได้เปิดเป็นแอป */
export function InstallAppButton({
  iconOnly = false,
  fullWidth = false,
  menuItemClass,
}: {
  iconOnly?: boolean;
  fullWidth?: boolean;
  /** ใช้เป็นรายการในเมนู (role="menuitem") แทนปุ่มปกติ */
  menuItemClass?: string;
}) {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [showIosHelp, setShowIosHelp] = useState(false);
  const [prompting, setPrompting] = useState(false);

  if (mode === "hidden") return null;

  const cls = menuItemClass
    ? menuItemClass
    : cn(
        buttonClass({ variant: "secondary", size: "sm", fullWidth }),
        "border-brand-200 text-brand-800 hover:bg-brand-50",
        iconOnly && "size-10 px-0",
      );
  const role = menuItemClass ? "menuitem" : undefined;
  const label = <span className={iconOnly ? "sr-only" : undefined}>ติดตั้งแอป</span>;

  async function handleInstall() {
    setPrompting(true);
    try {
      await promptInstall();
    } finally {
      setPrompting(false);
    }
  }

  if (mode === "prompt") {
    return (
      <button type="button" role={role} onClick={handleInstall} disabled={prompting} className={cls}>
        <DownloadIcon className={menuItemClass ? "size-4 text-ink-soft" : undefined} />
        {label}
      </button>
    );
  }

  // mode === "ios"
  return (
    <>
      <button
        type="button"
        role={role}
        onClick={() => setShowIosHelp(true)}
        aria-haspopup="dialog"
        className={cls}
      >
        <DownloadIcon className={menuItemClass ? "size-4 text-ink-soft" : undefined} />
        {label}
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
        <Button fullWidth className="mt-5" onClick={() => setShowIosHelp(false)}>
          เข้าใจแล้ว
        </Button>
      </Modal>
    </>
  );
}
