import { requireUser } from "@/lib/auth";
import { frequentCategoryIds, type FreqTx } from "@/lib/frequent";
import { todayInBangkok } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/types/database";

import { QuickAdd } from "./quick-add";

/** จำนวนรายการล่าสุดที่ใช้นับ "หมวดที่ใช้บ่อย" */
const SAMPLE = 300;

/** โหลดหมวดหมู่ + หมวดที่ใช้บ่อย (ฝั่ง server ผ่าน RLS) แล้วส่งให้ฟอร์มเพิ่มแบบเร็ว — ถ้าโหลดไม่ได้ก็ไม่แสดงปุ่ม (ไม่บล็อกหน้า) */
export async function QuickAddLoader() {
  await requireUser();
  const supabase = await createClient();
  const [cats, recent] = await Promise.all([
    supabase.from("categories").select("id, name, type, color, icon").order("name"),
    supabase
      .from("transactions")
      .select("type, category_id, occurred_on")
      .order("occurred_on", { ascending: false })
      .limit(SAMPLE),
  ]);
  if (cats.error) {
    console.error("[quick-add:categories]", cats.error.code, cats.error.message);
    return null;
  }
  const sample = (recent.data ?? []) as FreqTx[]; // ถ้า error ก็แค่ไม่มีหมวดที่ใช้บ่อย
  return (
    <QuickAdd
      categories={cats.data as Category[]}
      frequent={{ income: frequentCategoryIds(sample, "income"), expense: frequentCategoryIds(sample, "expense") }}
      today={todayInBangkok()}
    />
  );
}
