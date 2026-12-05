import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

type Tone = "danger" | "info" | "brand";

const TONE: Record<Tone, string> = {
  danger: "bg-danger-50 text-danger-700",
  info: "bg-info-50 text-info-800",
  brand: "bg-brand-100 text-brand-800",
};

/**
 * หน้าสถานะเต็มจอแบบเดียวกันทุกหน้า (404 / error / ออฟไลน์): การ์ดกลางจอ ไอคอน หัวเรื่อง คำอธิบาย ปุ่ม
 * เป็น component ล้วน (ไม่มี state) → ใช้ได้ทั้งใน Server และ Client Component และไม่ต้องใช้ JavaScript
 * เข้าด้วย animate-page-in (fade เบาๆ; ปิดอัตโนมัติเมื่อผู้ใช้ตั้งลดการเคลื่อนไหว)
 */
export function StatusPage({
  icon,
  tone = "danger",
  heading,
  title,
  children,
  actions,
  note,
  fullScreen = false,
}: {
  icon: ReactNode;
  tone?: Tone;
  /** ข้อความใหญ่เหนือหัวเรื่อง (เช่น 404) — ตกแต่งอย่างเดียว ซ่อนจาก screen reader */
  heading?: string;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
  note?: ReactNode;
  /** true = ใช้พื้นหลังเต็มจอเอง (global-error ที่ไม่มี layout ของแอป) */
  fullScreen?: boolean;
}) {
  return (
    <main
      id="main"
      className={cn("flex flex-1 items-center justify-center bg-canvas px-4 py-16", fullScreen && "min-h-dvh")}
    >
      <div className="animate-page-in w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
        <span className={cn("mx-auto flex size-14 items-center justify-center rounded-full", TONE[tone])}>{icon}</span>
        {heading && (
          <p className="money mt-4 text-5xl font-semibold text-brand-700" aria-hidden>
            {heading}
          </p>
        )}
        <h1 className={cn("text-xl font-semibold text-ink", heading ? "mt-2" : "mt-4")}>{title}</h1>
        {children && <div className="mt-2 text-ink-soft">{children}</div>}
        {note && <p className="mt-2 text-xs text-ink-soft">{note}</p>}
        {actions && <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">{actions}</div>}
      </div>
    </main>
  );
}
