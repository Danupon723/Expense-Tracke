import type { Metadata } from "next";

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
    <main id="main" className="flex flex-1 items-center justify-center bg-canvas px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-info-50 text-info-800">
          <WifiOffIcon className="size-7" />
        </span>
        <h1 className="mt-4 text-xl font-semibold text-ink">ไม่ได้เชื่อมต่ออินเทอร์เน็ต</h1>
        <p className="mt-2 text-ink-soft">
          ข้อมูลรายรับรายจ่ายต้องโหลดจากเซิร์ฟเวอร์ทุกครั้งเพื่อความปลอดภัย ตรวจสอบการเชื่อมต่อ
          Wi-Fi หรืออินเทอร์เน็ตมือถือ แล้วกดลองใหม่
        </p>
        <form method="get" className="mt-6">
          <button type="submit" className={buttonClass({ fullWidth: true })}>
            ลองใหม่
          </button>
        </form>
      </div>
    </main>
  );
}
