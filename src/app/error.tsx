"use client"; // error boundary ต้องเป็น Client Component

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // ใน production ข้อความ error จาก server ถูกซ่อน เหลือแค่ digest ไว้เทียบกับ log ฝั่ง server
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;

  return (
    <main id="main" className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center">
        <p className="text-4xl" aria-hidden>
          ⚠️
        </p>
        <h1 className="mt-3 text-xl font-semibold text-zinc-900">เกิดข้อผิดพลาด</h1>
        <p className="mt-2 text-zinc-600">
          ระบบทำงานผิดพลาดชั่วคราว ข้อมูลของคุณยังปลอดภัย กรุณาลองใหม่อีกครั้ง
        </p>
        {digest && <p className="mt-2 text-xs text-zinc-500">รหัสอ้างอิง: {digest}</p>}
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => retry()}
            className="rounded-lg bg-emerald-700 px-4 py-2.5 font-medium text-white transition hover:bg-emerald-800"
          >
            ลองใหม่
          </button>
          <Link
            href="/dashboard"
            className="rounded-lg border border-zinc-300 px-4 py-2.5 font-medium text-zinc-700 transition hover:bg-zinc-50"
          >
            กลับหน้าแดชบอร์ด
          </Link>
        </div>
      </div>
    </main>
  );
}
