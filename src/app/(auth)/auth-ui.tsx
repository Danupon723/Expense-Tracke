import Link from "next/link";
import type { InputHTMLAttributes, ReactNode } from "react";

import { Logo } from "@/components/app-logo";
import { Button } from "@/components/ui/button";
import { controlClass } from "@/components/ui/field";
import { CheckIcon, ErrorIcon } from "@/components/ui/icons";
import { Notice } from "@/components/ui/notice";

const POINTS = [
  "บันทึกรายรับรายจ่ายได้ใน 10 วินาที",
  "ดูกราฟสรุปรายเดือนและเทียบกับเดือนก่อน",
  "ตั้งงบรายหมวด พร้อมเตือนก่อนใช้เกิน",
  "ข้อมูลของคุณเห็นได้เฉพาะคุณ ส่งออกหรือลบได้ทุกเมื่อ",
];

/**
 * กรอบหน้า login/signup/ลืมรหัสผ่าน: จอใหญ่แบ่งสองฝั่ง (แบรนด์ + ฟอร์ม) มือถือเหลือฟอร์มพร้อมโลโก้
 * ฝั่งแบรนด์เป็นสีครามเข้มคงที่ทั้งสองธีม (เหมือนไอคอนแอป) — ข้อความบนพื้นนี้ผ่าน contrast ทั้งหมด
 */
export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <main id="main" className="safe-top flex min-h-dvh flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside
        aria-hidden="false"
        className="relative hidden flex-col justify-between overflow-hidden bg-[#2c3a96] p-12 text-[#ffffff] lg:flex"
      >
        {/* ลวดลายเส้นโค้งซ้อนจางๆ เป็นแค่ตกแต่ง */}
        <svg aria-hidden viewBox="0 0 400 400" className="pointer-events-none absolute -bottom-24 -right-24 size-[28rem] text-[#ffffff1a]" fill="none" stroke="currentColor" strokeWidth="2">
          {[40, 80, 120, 160, 200].map((r) => (
            <circle key={r} cx="200" cy="200" r={r} />
          ))}
        </svg>
        <Link href="/" className="relative inline-flex items-center gap-2.5 rounded-lg text-xl font-semibold">
          <Logo showName={false} className="[&_svg]:size-10" />
          Expense Tracker
        </Link>
        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold leading-snug">รู้ว่าเงินไปไหน ก่อนสิ้นเดือน</h2>
          <ul className="mt-8 space-y-4">
            {POINTS.map((p) => (
              <li key={p} className="flex items-start gap-3 text-[#e3e7ff]">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-[#ffffff26]">
                  <CheckIcon className="size-3.5" />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-[#c9d0ff]">สกุลเงินบาท (THB) · ใช้ได้ทั้งมือถือและคอมพิวเตอร์</p>
      </aside>

      <div className="flex flex-1 items-center justify-center bg-canvas px-4 py-10">
        <div className="w-full max-w-sm animate-page-in">
          <Link href="/" className="mb-8 flex justify-center rounded-lg lg:hidden" aria-label="Expense Tracker">
            <Logo />
          </Link>
          <div className="rounded-2xl border border-line bg-surface p-7 shadow-card sm:p-8">
            <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
            <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>
          <p className="mt-6 text-center text-sm text-ink-soft">{footer}</p>
        </div>
      </div>
    </main>
  );
}

export function Field({
  id,
  label,
  error,
  ...input
}: InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  error?: string;
}) {
  const errorId = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-zinc-700">
        {label}
      </label>
      <input
        id={id}
        name={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={controlClass}
        {...input}
      />
      {error && (
        <p id={errorId} className="mt-1 flex items-start gap-1.5 text-sm text-danger-600">
          <ErrorIcon className="mt-0.5 size-4" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export function FormAlert({ kind, children }: { kind: "error" | "success"; children: ReactNode }) {
  return <Notice tone={kind === "error" ? "danger" : "success"}>{children}</Notice>;
}

export function SubmitButton({
  pending,
  pendingText,
  children,
  disabled,
}: {
  pending: boolean;
  pendingText: string;
  children: ReactNode;
  /** ปิดปุ่มโดยไม่ใช่สถานะกำลังส่ง (เช่น รอนับถอยหลัง) */
  disabled?: boolean;
}) {
  return (
    <Button type="submit" fullWidth loading={pending} loadingLabel={pendingText} disabled={disabled}>
      {pending ? pendingText : children}
    </Button>
  );
}
