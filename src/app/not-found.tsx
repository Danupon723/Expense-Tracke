import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "ไม่พบหน้านี้" };

export default function NotFound() {
  return (
    <main id="main" className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center">
        <p className="text-5xl font-bold text-zinc-300" aria-hidden>
          404
        </p>
        <h1 className="mt-3 text-xl font-semibold text-zinc-900">ไม่พบหน้าที่คุณต้องการ</h1>
        <p className="mt-2 text-zinc-600">ลิงก์อาจไม่ถูกต้อง หรือหน้านี้ถูกย้ายไปแล้ว</p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex rounded-lg bg-emerald-700 px-4 py-2.5 font-medium text-white transition hover:bg-emerald-800"
        >
          กลับหน้าแดชบอร์ด
        </Link>
      </div>
    </main>
  );
}
