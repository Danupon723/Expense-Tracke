import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

/**
 * สร้างรายการที่ถึงกำหนดจากรายการประจำของผู้ใช้ปัจจุบัน (rpc ใน 004_recurring.sql)
 *
 * - เรียกผ่าน client ที่ผูกกับ session → ฟังก์ชันเป็น SECURITY INVOKER จึงมี RLS
 * - cache(): เรียกกี่ครั้งใน request เดียวก็ยิงจริงครั้งเดียว (ครั้งเดียวต่อการโหลดหน้า)
 * - ไม่ throw: ถ้าล้มเหลวแค่ log แล้วให้หน้าแสดงผลต่อ (คืน null)
 * - ต้องเรียกหลัง requireUser() (ซึ่งรอ connection()) → ไม่ถูกรันตอน prerender/prefetch
 *
 * คืนจำนวนรายการที่สร้างใหม่ หรือ null ถ้าล้มเหลว
 */
export const generateDueRecurring = cache(async (): Promise<number | null> => {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("generate_recurring_transactions");
    if (error) {
      console.error("[recurring:generate]", error.code, error.message);
      return null;
    }
    return typeof data === "number" ? data : 0;
  } catch (error) {
    const e = error as { message?: string };
    console.error("[recurring:generate]", e.message);
    return null;
  }
});
