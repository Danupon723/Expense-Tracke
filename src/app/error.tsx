"use client"; // error boundary ต้องเป็น Client Component

import Link from "next/link";
import { useEffect } from "react";

import { buttonClass } from "@/components/ui/button";
import { ErrorIcon } from "@/components/ui/icons";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // ใน production ข้อความ error จาก server ถูกซ่อน เหลือแค่ digest ไว้เทียบกับ log ฝั่ง server
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;

  return (
    <main id="main" className="flex flex-1 items-center justify-center bg-canvas px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-danger-50 text-danger-700">
          <ErrorIcon className="size-7" />
        </span>
        <h1 className="mt-4 text-xl font-semibold text-ink">หน้านี้ทำงานผิดพลาด</h1>
        <p className="mt-2 text-ink-soft">
          เกิดข้อผิดพลาดชั่วคราวฝั่งระบบ ข้อมูลของคุณยังอยู่ครบและปลอดภัย ลองโหลดหน้านี้ใหม่อีกครั้ง
          หากยังไม่ได้ ให้กลับไปที่แดชบอร์ดก่อน
        </p>
        {digest && <p className="mt-2 text-xs text-ink-soft">รหัสอ้างอิง: {digest}</p>}
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button type="button" onClick={() => retry()} className={buttonClass()}>
            โหลดหน้านี้ใหม่
          </button>
          <Link href="/dashboard" className={buttonClass({ variant: "secondary" })}>
            กลับหน้าแดชบอร์ด
          </Link>
        </div>
      </div>
    </main>
  );
}
