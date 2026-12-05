"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/cn";

import { CheckIcon, CloseIcon, ErrorIcon, InfoIcon, WarningIcon } from "./icons";

export type ToastTone = "success" | "danger" | "warning" | "info";
type ToastAction = { label: string; onClick: () => void };
type ToastInput = { tone?: ToastTone; title: string; description?: string; duration?: number; action?: ToastAction };
type ToastItem = Required<Pick<ToastInput, "tone" | "title" | "duration">> & { id: number; description?: string; action?: ToastAction; closing?: boolean };

const TONE: Record<ToastTone, { cls: string; icon: ReactNode; label: string }> = {
  success: { cls: "border-success-200 text-success-800", icon: <CheckIcon className="size-5" />, label: "สำเร็จ" },
  danger: { cls: "border-danger-200 text-danger-700", icon: <ErrorIcon className="size-5" />, label: "ผิดพลาด" },
  warning: { cls: "border-warning-200 text-warning-900", icon: <WarningIcon className="size-5" />, label: "คำเตือน" },
  info: { cls: "border-info-200 text-info-800", icon: <InfoIcon className="size-5" />, label: "ข้อมูล" },
};

const ToastContext = createContext<{ show: (t: ToastInput) => number; dismiss: (id: number) => void } | null>(null);

/** ใช้ใน Client Component: const toast = useToast(); toast.show({ tone: "success", title: "บันทึกแล้ว" }) */
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast ต้องใช้ภายใน <ToastProvider>");
  return ctx;
}

/**
 * วางครั้งเดียวใน root layout
 * - พื้นที่แจ้งเตือนเป็น live region (aria-live="polite") ที่มีอยู่ก่อนข้อความเข้ามา → screen reader อ่านข้อความใหม่แน่นอน
 *   ข้อความผิดพลาดใช้ role="alert" (อ่านทันที) · toast ที่มีปุ่ม (เช่น "เลิกทำ") เข้าถึงด้วยคีย์บอร์ดได้
 * - หยุดนับเวลาปิดเองเมื่อเมาส์อยู่บน/โฟกัสอยู่ในแจ้งเตือน · ปุ่มปิดเข้าถึงด้วยคีย์บอร์ดได้
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  // ปิดแล้วเล่นแอนิเมชันออก ~180ms ก่อนถอดออกจริง
  const dismiss = useCallback((id: number) => {
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, closing: true } : x)));
    window.setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 180);
  }, []);
  const show = useCallback((t: ToastInput) => {
    const id = nextId.current++;
    setItems((xs) => [
      ...xs.slice(-3),
      { id, tone: t.tone ?? "info", title: t.title, description: t.description, duration: t.duration ?? 5000, action: t.action },
    ]);
    return id;
  }, []);
  const value = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext value={value}>
      {children}
      <div
        role="region"
        aria-live="polite"
        aria-relevant="additions text"
        aria-label="การแจ้งเตือน"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:items-end"
      >
        {items.map((t) => (
          <ToastCard key={t.id} item={t} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext>
  );
}

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: (id: number) => void }) {
  const [paused, setPaused] = useState(false);
  const tone = TONE[item.tone];

  useEffect(() => {
    if (paused || item.duration <= 0) return;
    const timer = setTimeout(() => onDismiss(item.id), item.duration);
    return () => clearTimeout(timer);
  }, [paused, item.duration, item.id, onDismiss]);

  return (
    <div
      role={item.tone === "danger" ? "alert" : undefined}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={cn(
        "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-surface p-4 shadow-pop",
        item.closing ? "animate-toast-out" : "animate-toast-in",
        tone.cls,
      )}
    >
      <span className="mt-0.5">{tone.icon}</span>
      <div className="min-w-0 flex-1 text-ink">
        <p className="font-medium">
          <span className="sr-only">{tone.label}: </span>
          {item.title}
        </p>
        {item.description && <p className="mt-0.5 text-sm text-ink-soft">{item.description}</p>}
      </div>
      {item.action && (
        <button
          type="button"
          onClick={() => {
            item.action?.onClick();
            onDismiss(item.id);
          }}
          className="-my-1 inline-flex min-h-10 shrink-0 items-center rounded-lg px-3 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50"
        >
          {item.action.label}
        </button>
      )}
      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        className="-m-2 inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-sunken hover:text-ink"
      >
        <CloseIcon />
        <span className="sr-only">ปิดการแจ้งเตือน</span>
      </button>
    </div>
  );
}
