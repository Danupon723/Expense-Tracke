import type { Metadata, Viewport } from "next";
import { Noto_Sans_Thai } from "next/font/google";

import "./globals.css";

// ฟอนต์ที่มีอักษรไทย (และละติน) — โหลดผ่าน next/font จึง self-host ไม่เรียก Google ตอนใช้งาน
const notoSansThai = Noto_Sans_Thai({
  variable: "--font-noto-sans-thai",
  subsets: ["thai", "latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Expense Tracker — บันทึกรายรับรายจ่าย",
    template: "%s — Expense Tracker",
  },
  description: "บันทึกรายรับรายจ่ายส่วนตัว ดูสรุปรายเดือนและกราฟสัดส่วนค่าใช้จ่ายแยกตามหมวดหมู่",
  applicationName: "Expense Tracker",
  // ข้อมูลส่วนตัวหลัง login — ไม่ต้องให้ search engine เก็บ
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={`${notoSansThai.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <a
          href="#main"
          className="sr-only z-50 rounded-lg bg-white px-4 py-2 font-medium text-emerald-700 shadow focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          ข้ามไปยังเนื้อหาหลัก
        </a>
        {children}
      </body>
    </html>
  );
}
