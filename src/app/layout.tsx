import type { Metadata, Viewport } from "next";
import { Noto_Sans_Thai } from "next/font/google";

import { InstallPromptListener } from "@/components/install-prompt-listener";
import { ServiceWorkerRegister } from "@/components/service-worker-register";

import "./globals.css";
import { THEME_COLOR } from "./manifest";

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
  // iOS: เปิดจากหน้าโฮมแบบเต็มจอ (ไม่มีแถบ Safari)
  // statusBarStyle "default" = แถบสถานะพื้นขาวตัวอักษรดำ เนื้อหาไม่ลอดใต้แถบสถานะ (เข้ากับ navbar สีขาว)
  appleWebApp: {
    capable: true,
    title: "รายรับรายจ่าย",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
  // ไอคอน: Next ใส่ <link> ให้อัตโนมัติจาก src/app/icon.svg และ src/app/apple-icon.png
};

export const viewport: Viewport = {
  themeColor: THEME_COLOR,
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  // ใช้พื้นที่เต็มจอรวมรอยบาก — ระยะ safe area จัดการใน globals.css / navbar ด้วย env(safe-area-inset-*)
  viewportFit: "cover",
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
        <ServiceWorkerRegister />
        {/* ดัก beforeinstallprompt ตั้งแต่หน้าแรก (เช่น /login) ให้ปุ่ม "ติดตั้งแอป" ใน navbar ใช้หลัง login */}
        <InstallPromptListener />
      </body>
    </html>
  );
}
