// รูปลักษณ์ของหมวดหมู่ (ไอคอน + สี)
//   ผู้ใช้เลือกเองได้ (คอลัมน์ categories.color / categories.icon เก็บ "รหัส" จากชุดด้านล่าง)
//   ถ้าไม่ได้เลือก (NULL = อัตโนมัติ) ใช้แบบเดิม:
//     สี: ช่องสีของหมวดรายจ่ายตามลำดับชื่อ (categorySlots) ตรงกับสีในกราฟวงกลม · รายรับใช้สีเขียว
//     ไอคอน: เดาจากชื่อหมวด (คำไทยที่พบบ่อย) ไม่เจอ = ไอคอนป้ายกำกับทั่วไป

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
  // รายรับ: เขียวของรายรับ เว้นแต่ผู้ใช้เลือกสีเอง
  if (type === "income") return slot === null || slot === undefined || slot > 7 ? "var(--color-income-500)" : `var(--cat-${slot})`;
  return slot === null || slot === undefined || slot > 7 ? "var(--cat-neutral)" : `var(--cat-${slot})`;
}

// ---------------------------------------------------------------- ชุดที่ให้ผู้ใช้เลือก

/** รหัสสีที่เลือกได้ = ช่องสีกราฟ 0–7 (CVD-safe และผ่าน contrast ทั้งสองธีมอยู่แล้ว) — ห้ามสลับลำดับ */
export const CATEGORY_COLORS = ["c0", "c1", "c2", "c3", "c4", "c5", "c6", "c7"] as const;
export type CategoryColorKey = (typeof CATEGORY_COLORS)[number];

/** ชื่อสีภาษาไทย (ไว้ให้ screen reader อ่าน — สีไม่ใช่ข้อมูลอย่างเดียว) เรียงตามช่องสีใน chart-colors */
export const CATEGORY_COLOR_NAMES: Record<CategoryColorKey, string> = {
  c0: "น้ำเงิน",
  c1: "ส้ม",
  c2: "เขียวอมฟ้า",
  c3: "เหลือง",
  c4: "ชมพู",
  c5: "เขียว",
  c6: "ม่วง",
  c7: "แดง",
};

/** ไอคอนที่เลือกได้ (ไม่รวม "default" — เลือก "อัตโนมัติ" แทน) */
export const CATEGORY_ICON_KEYS = [
  "food",
  "transport",
  "home",
  "shopping",
  "health",
  "bill",
  "fun",
  "education",
  "gift",
  "salary",
  "extra",
] as const satisfies readonly CategoryIconKey[];
export type SelectableIconKey = (typeof CATEGORY_ICON_KEYS)[number];

export const CATEGORY_ICON_LABELS: Record<SelectableIconKey, string> = {
  food: "อาหาร",
  transport: "เดินทาง",
  home: "ที่พัก",
  shopping: "ช้อปปิ้ง",
  health: "สุขภาพ",
  bill: "บิล/ค่าบริการ",
  fun: "บันเทิง",
  education: "การศึกษา",
  gift: "ของขวัญ/บริจาค",
  salary: "เงินเดือน",
  extra: "รายได้เสริม",
};

export const isCategoryColor = (v: unknown): v is CategoryColorKey => (CATEGORY_COLORS as readonly unknown[]).includes(v);
export const isSelectableIcon = (v: unknown): v is SelectableIconKey => (CATEGORY_ICON_KEYS as readonly unknown[]).includes(v);

/** รหัสสี "c3" → ช่องสี 3 (ไม่ใช่รหัสที่รู้จัก/ว่าง → null = อัตโนมัติ) */
export function colorKeyToSlot(color: string | null | undefined): number | null {
  return isCategoryColor(color) ? CATEGORY_COLORS.indexOf(color) : null;
}

/** ไอคอนที่ใช้จริง: ที่ผู้ใช้เลือก (ถ้ารู้จัก) ไม่งั้นเดาจากชื่อ */
export function resolveIconKey(name: string, icon: string | null | undefined): CategoryIconKey {
  return isSelectableIcon(icon) ? icon : iconKeyFor(name);
}
