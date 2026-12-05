import type { Metadata } from "next";
import Link from "next/link";

import { LogoMark } from "@/components/app-logo";
import { StatusPage } from "@/components/status-page";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "ไม่พบหน้านี้" };

export default function NotFound() {
  return (
    <StatusPage
      tone="brand"
      icon={<LogoMark className="size-14" />}
      heading="404"
      title="ไม่พบหน้าที่คุณต้องการ"
      actions={
        <Link href="/dashboard" className={buttonClass()}>
          กลับหน้าแดชบอร์ด
        </Link>
      }
    >
      ลิงก์อาจพิมพ์ไม่ถูกต้อง หรือหน้านี้ถูกย้ายไปแล้ว
    </StatusPage>
  );
}
