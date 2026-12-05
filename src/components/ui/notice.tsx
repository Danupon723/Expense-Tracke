import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

import { CheckIcon, ErrorIcon, InfoIcon, WarningIcon } from "./icons";
import { RetryButton } from "./retry-button";

type Tone = "danger" | "warning" | "success" | "info";

const TONE: Record<Tone, { cls: string; icon: ReactNode }> = {
  danger: { cls: "border-danger-200 bg-danger-50 text-danger-700", icon: <ErrorIcon className="size-5" /> },
  warning: { cls: "border-warning-200 bg-warning-50 text-warning-900", icon: <WarningIcon className="size-5" /> },
  success: { cls: "border-success-200 bg-success-50 text-success-800", icon: <CheckIcon className="size-5" /> },
  info: { cls: "border-info-200 bg-info-50 text-info-800", icon: <InfoIcon className="size-5" /> },
};

/** กล่องข้อความแจ้งผล (ผิดพลาด/เตือน/สำเร็จ/ข้อมูล) — มีไอคอนเสมอ; danger ใช้ role="alert" ที่เหลือ role="status" */
export function Notice({
  tone = "info",
  title,
  children,
  action,
  className,
}: {
  tone?: Tone;
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const t = TONE[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("flex items-start gap-3 rounded-xl border px-4 py-3", t.cls, className)}
    >
      <span className="mt-0.5">{t.icon}</span>
      <div className="min-w-0 flex-1">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className={cn("text-sm", title && "mt-0.5")}>{children}</div>}
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  );
}

/**
 * ข้อความเมื่อโหลดข้อมูลไม่สำเร็จ — บอกว่าเกิดอะไร + ทำอะไรต่อได้
 * ปุ่ม "ลองใหม่" โหลดเฉพาะส่วนข้อมูลของหน้าซ้ำ ไม่ต้องรีเฟรชทั้งหน้า (ใส่ใน Server Component ได้)
 */
export function LoadError({ what = "ข้อมูล" }: { what?: string }) {
  return (
    <Notice tone="danger" title={`โหลด${what}ไม่สำเร็จ`} action={<RetryButton />}>
      เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ในขณะนี้ ข้อมูลของคุณยังอยู่ครบ — กด “ลองใหม่” หรือตรวจสอบการเชื่อมต่ออินเทอร์เน็ต
    </Notice>
  );
}
