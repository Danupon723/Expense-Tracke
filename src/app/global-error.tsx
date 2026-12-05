"use client"; // error boundary ต้องเป็น Client Component

import { Anuphan } from "next/font/google";
import { useEffect } from "react";

import { errorDigest } from "@/components/error-view";
import { StatusPage } from "@/components/status-page";
import { buttonClass } from "@/components/ui/button";
import { ErrorIcon } from "@/components/ui/icons";
import { THEME_INIT_SCRIPT } from "@/lib/theme";

import "./globals.css";

const anuphan = Anuphan({ variable: "--font-anuphan", subsets: ["thai", "latin"], display: "swap" });

/**
 * error ระดับ root layout — ตัวนี้ "แทน" root layout ทั้งหมด จึงต้องมี <html>/<body>, CSS, ฟอนต์ และสคริปต์ธีมเอง
 * ไม่ใช้ next/link / provider ใดๆ ของแอป (อาจเป็นต้นเหตุของ error) — ปุ่มกลับหน้าแรกเป็นลิงก์ธรรมดา (โหลดหน้าใหม่ทั้งหน้า)
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = errorDigest(error);

  useEffect(() => {
    console.error("[ui-global-error]", digest ?? "no-digest");
  }, [digest]);

  return (
    <html lang="th" className={`${anuphan.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <title>เกิดข้อผิดพลาด — Expense Tracker</title>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <StatusPage
          fullScreen
          icon={<ErrorIcon className="size-7" />}
          title="ระบบขัดข้องชั่วคราว"
          note={digest ? <>รหัสอ้างอิง: <span className="money">{digest}</span></> : undefined}
          actions={
            <>
              <button type="button" onClick={() => retry()} className={buttonClass()}>
                ลองอีกครั้ง
              </button>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- ตั้งใจโหลดหน้าใหม่ทั้งหน้า เพราะ router/layout อาจเสียหาย */}
              <a href="/" className={buttonClass({ variant: "secondary" })}>
                กลับหน้าแรก
              </a>
            </>
          }
        >
          แอปเปิดไม่สำเร็จในขณะนี้ ข้อมูลของคุณยังอยู่ครบและปลอดภัย ลองอีกครั้ง หากยังไม่ได้ ให้รอสักครู่แล้วเปิดแอปใหม่
        </StatusPage>
      </body>
    </html>
  );
}
