import type { Metadata } from "next";
import Link from "next/link";

import { LogoMark } from "@/components/app-logo";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "ไม่พบหน้านี้" };

export default function NotFound() {
  return (
    <main id="main" className="flex flex-1 items-center justify-center bg-canvas px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
        <LogoMark className="mx-auto size-14" />
        <p className="money mt-5 text-5xl font-semibold text-brand-700" aria-hidden>
          404
        </p>
        <h1 className="mt-2 text-xl font-semibold text-ink">ไม่พบหน้าที่คุณต้องการ</h1>
        <p className="mt-2 text-ink-soft">ลิงก์อาจพิมพ์ไม่ถูกต้อง หรือหน้านี้ถูกย้ายไปแล้ว</p>
        <Link href="/dashboard" className={buttonClass({ className: "mt-6" })}>
          กลับหน้าแดชบอร์ด
        </Link>
      </div>
    </main>
  );
}
