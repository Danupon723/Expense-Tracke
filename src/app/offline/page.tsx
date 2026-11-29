import type { Metadata } from "next";

export const metadata: Metadata = { title: "ออฟไลน์" };

/**
 * หน้าที่ service worker แสดงเมื่อเปิดหน้าใดๆ ขณะไม่มีอินเทอร์เน็ต
 * ต้องเป็นหน้า static ล้วน: ไม่มีข้อมูลผู้ใช้ ไม่เรียก Supabase ไม่ต้อง login (ถูก precache ไว้)
 * ปุ่ม "ลองใหม่" เป็นฟอร์ม GET ไปยัง URL เดิม → ใช้ได้แม้ JavaScript ยังไม่ถูกแคช
 */
export default function OfflinePage() {
  return (
    <main id="main" className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center">
        <p className="text-4xl" aria-hidden>
          📡
        </p>
        <h1 className="mt-3 text-xl font-semibold text-zinc-900">ไม่ได้เชื่อมต่ออินเทอร์เน็ต</h1>
        <p className="mt-2 text-zinc-600">
          ข้อมูลรายรับรายจ่ายต้องโหลดจากเซิร์ฟเวอร์ทุกครั้งเพื่อความปลอดภัย กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่
        </p>
        <form method="get" className="mt-6">
          <button
            type="submit"
            className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 font-medium text-white transition hover:bg-emerald-800"
          >
            ลองใหม่
          </button>
        </form>
      </div>
    </main>
  );
}
