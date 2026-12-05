// รูปลักษณ์ของหมวดหมู่ (ไอคอน + สี) — ไม่ต้องมีคอลัมน์ใหม่ในฐานข้อมูล:
//   สี: ช่องสีของหมวดรายจ่าย (categorySlots) ตรงกับสีในกราฟวงกลม · รายรับใช้สีเขียว
//   ไอคอน: เดาจากชื่อหมวด (คำไทยที่พบบ่อย) ไม่เจอ = ไอคอนป้ายกำกับทั่วไป

export type CategoryIconKey =
  | "food"
  | "transport"
  | "home"
  | "shopping"
  | "health"
  | "salary"
  | "extra"
  | "bill"
  | "fun"
  | "education"
  | "gift"
  | "default";

const RULES: [CategoryIconKey, RegExp][] = [
  ["food", /อาหาร|กิน|ข้าว|กาแฟ|เครื่องดื่ม|ร้านอาหาร|ขนม|food|meal|coffee/i],
  ["transport", /เดินทาง|รถ|น้ำมัน|แท็กซี่|ค่าโดยสาร|ทางด่วน|ที่จอด|taxi|fuel|transport/i],
  ["home", /ที่พัก|ค่าเช่า|บ้าน|หอพัก|คอนโด|rent|home|house/i],
  ["shopping", /ช้อป|เสื้อผ้า|ของใช้|เครื่องสำอาง|shop/i],
  ["health", /สุขภาพ|ยา|หมอ|โรงพยาบาล|ฟิตเนส|ออกกำลัง|health|medic/i],
  ["salary", /เงินเดือน|โบนัส|ค่าจ้าง|salary|wage|bonus/i],
  ["extra", /รายได้เสริม|ฟรีแลนซ์|ขายของ|ดอกเบี้ย|ปันผล|freelance|interest|dividend/i],
  ["bill", /ค่าน้ำ|ค่าไฟ|อินเทอร์เน็ต|โทรศัพท์|ค่าบริการ|ประกัน|บิล|ผ่อน|หนี้|bill|utilit/i],
  ["fun", /บันเทิง|หนัง|เกม|ท่องเที่ยว|เที่ยว|สตรีมมิ่ง|fun|movie|travel/i],
  ["education", /การศึกษา|เรียน|หนังสือ|คอร์ส|ค่าเทอม|school|book|course/i],
  ["gift", /ของขวัญ|บริจาค|ทำบุญ|gift|donat/i],
];

export function iconKeyFor(name: string): CategoryIconKey {
  for (const [key, re] of RULES) if (re.test(name)) return key;
  return "default";
}

/**
 * ค่า CSS ของสีหมวด (ตัวแปร --cat-N ใน globals.css สลับตามธีมเอง)
 * slot: ช่องสีของหมวดรายจ่าย (null/undefined = เทา) · รายรับใช้สีเขียวของรายรับ
 */
export function categoryCssColor(type: "income" | "expense", slot: number | null | undefined): string {
  if (type === "income") return "var(--color-income-500)";
  return slot === null || slot === undefined || slot > 7 ? "var(--cat-neutral)" : `var(--cat-${slot})`;
}
