import type { Metadata } from "next";

import { StatusPage } from "@/components/status-page";
import { buttonClass } from "@/components/ui/button";
import { WifiOffIcon } from "@/components/ui/icons";

export const metadata: Metadata = { title: "ออฟไลน์" };

/**
 * หน้าที่ service worker แสดงเมื่อเปิดหน้าใดๆ ขณะไม่มีอินเทอร์เน็ต
 * ต้องเป็นหน้า static ล้วน: ไม่มีข้อมูลผู้ใช้ ไม่เรียก Supabase ไม่ต้อง login (ถูก precache ไว้)
 * ปุ่ม "ลองใหม่" เป็นฟอร์ม GET ไปยัง URL เดิม → ใช้ได้แม้ JavaScript ยังไม่ถูกแคช
 */
export default function OfflinePage() {
  return (
    <StatusPage
      tone="info"
      icon={<WifiOffIcon className="size-7" />}
      title="ไม่ได้เชื่อมต่ออินเทอร์เน็ต"
      actions={
        <form method="get" className="w-full">
          <button type="submit" className={buttonClass({ fullWidth: true })}>
            ลองใหม่
          </button>
        </form>
      }
    >
      ข้อมูลรายรับรายจ่ายต้องโหลดจากเซิร์ฟเวอร์ทุกครั้งเพื่อความปลอดภัย ตรวจสอบการเชื่อมต่อ
      Wi-Fi หรืออินเทอร์เน็ตมือถือ แล้วกดลองใหม่
    </StatusPage>
  );
}
