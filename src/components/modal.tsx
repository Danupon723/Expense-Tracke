"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

import { cn } from "@/lib/cn";

import { CloseIcon } from "./ui/icons";

/**
 * กล่องโต้ตอบบน <dialog> ของ browser (showModal)
 * - จัดการ focus ให้: ย้าย focus เข้ากล่อง, วน Tab ภายในกล่อง, Esc ปิด และคืน focus ให้ปุ่มที่เปิดตอนปิด
 * - ใส่ autoFocus ที่ element ที่ควรได้ focus ก่อน (เช่น ช่องแรกของฟอร์ม หรือปุ่ม "ยกเลิก" ของกล่องยืนยัน)
 * - ล็อกการเลื่อนหน้าพื้นหลังขณะเปิด · คลิกพื้นมืด = ปิด
 */
export function Modal({
  open,
  title,
  description,
  onClose,
  size = "md",
  children,
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  size?: "sm" | "md" | "lg";
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId(); // หลาย modal ในหน้าเดียวกันจะได้ id ไม่ซ้ำ
  const descId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // ล็อกการเลื่อนของหน้าพื้นหลังขณะเปิด
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = prev;
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        // คลิกพื้นหลัง (นอกกล่อง) = ปิด
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      className={cn(
        // มือถือ: bottom sheet (ชิดขอบล่าง เต็มความกว้าง เลื่อนขึ้น) · sm ขึ้นไป: กล่องกลางจอ fade + scale
        "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl border border-line bg-surface p-0 text-ink shadow-pop backdrop:bg-black/50 backdrop:animate-fade-in open:animate-dialog-in",
        "max-sm:mb-0 max-sm:mt-auto max-sm:max-h-[92dvh] max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 max-sm:open:animate-sheet-in",
        size === "sm" && "max-w-sm",
        size === "md" && "max-w-md",
        size === "lg" && "max-w-2xl",
      )}
    >
      {open && (
        <div className="p-6 max-sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 id={titleId} className="text-lg font-semibold text-ink">
                {title}
              </h2>
              {description && (
                <p id={descId} className="mt-1 text-sm text-ink-soft">
                  {description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="-mr-2 -mt-1 inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-sunken hover:text-ink"
            >
              <CloseIcon className="size-5" />
              <span className="sr-only">ปิด</span>
            </button>
          </div>
          <div className="mt-4">{children}</div>
        </div>
      )}
    </dialog>
  );
}
