import { describe, expect, it } from "vitest";

import {
  categorySlots,
  currentYearMonth,
  groupByMonth,
  inMonth,
  groupExpensesByCategory,
  lastNMonths,
  monthRange,
  percentChange,
  resolveMonth,
  shiftMonth,
  summarize,
  type CategoryLike,
  type TxLike,
} from "./dashboard";

const FOOD = "00000000-0000-4000-8000-000000000001";
const TRAVEL = "00000000-0000-4000-8000-000000000002";
const SALARY = "00000000-0000-4000-8000-000000000003";

const categories: CategoryLike[] = [
  { id: FOOD, name: "อาหาร", type: "expense" },
  { id: TRAVEL, name: "เดินทาง", type: "expense" },
  { id: SALARY, name: "เงินเดือน", type: "income" },
];

const tx = (
  type: TxLike["type"],
  amount: number | string,
  occurred_on: string,
  category_id: string | null = null,
): TxLike => ({ type, amount, occurred_on, category_id });

describe("summarize", () => {
  it("รวมรายรับ รายจ่าย และคงเหลือ", () => {
    expect(
      summarize([tx("income", 30000, "2026-11-01"), tx("expense", 1234.5, "2026-11-02"), tx("expense", "65.25", "2026-11-03")]),
    ).toEqual({ income: 30000, expense: 1299.75, balance: 28700.25 });
  });

  it("ไม่มีปัญหาทศนิยม float (0.1 + 0.2)", () => {
    expect(summarize([tx("expense", 0.1, "2026-11-01"), tx("expense", 0.2, "2026-11-01")]).expense).toBe(0.3);
  });

  it("คงเหลือติดลบได้ และรายการว่างได้ 0", () => {
    expect(summarize([tx("expense", 500, "2026-11-01")]).balance).toBe(-500);
    expect(summarize([])).toEqual({ income: 0, expense: 0, balance: 0 });
  });
});

describe("groupExpensesByCategory", () => {
  it("รวมเฉพาะรายจ่าย แยกหมวด เรียงมากไปน้อย พร้อมเปอร์เซ็นต์", () => {
    const slices = groupExpensesByCategory(
      [
        tx("expense", 100, "2026-11-01", FOOD),
        tx("expense", 200, "2026-11-02", FOOD),
        tx("expense", 100, "2026-11-03", TRAVEL),
        tx("income", 99999, "2026-11-01", SALARY),
      ],
      categories,
    );
    expect(slices.map((s) => [s.name, s.amount, s.percent])).toEqual([
      ["อาหาร", 300, 75],
      ["เดินทาง", 100, 25],
    ]);
  });

  it("สีผูกกับหมวด (ตามชื่อ) ไม่ใช่อันดับยอด", () => {
    const a = groupExpensesByCategory([tx("expense", 900, "2026-11-01", FOOD), tx("expense", 1, "2026-11-01", TRAVEL)], categories);
    const b = groupExpensesByCategory([tx("expense", 1, "2026-11-01", FOOD), tx("expense", 900, "2026-11-01", TRAVEL)], categories);
    const slotOf = (s: typeof a, id: string) => s.find((x) => x.key === id)?.colorSlot;
    expect(slotOf(a, FOOD)).toBe(slotOf(b, FOOD));
    expect(slotOf(a, TRAVEL)).toBe(slotOf(b, TRAVEL));
    expect(slotOf(a, FOOD)).not.toBe(slotOf(a, TRAVEL));
  });

  it("ไม่ระบุหมวด / หมวดที่ถูกลบ รวมเป็น 'ไม่ระบุหมวดหมู่' สีเทา อยู่ท้ายสุด", () => {
    const slices = groupExpensesByCategory(
      [tx("expense", 500, "2026-11-01", null), tx("expense", 50, "2026-11-01", "deleted-id"), tx("expense", 10, "2026-11-01", FOOD)],
      categories,
    );
    expect(slices.at(-1)).toMatchObject({ key: "uncategorized", name: "ไม่ระบุหมวดหมู่", amount: 550, colorSlot: null });
    expect(slices[0].name).toBe("อาหาร");
  });

  it("หมวดที่เกิน 8 สีรวมเป็น 'อื่นๆ'", () => {
    const many: CategoryLike[] = Array.from({ length: 10 }, (_, i) => ({
      id: `c${i}`,
      name: `หมวด${i}`,
      type: "expense",
    }));
    const slices = groupExpensesByCategory(many.map((c) => tx("expense", 10, "2026-11-01", c.id)), many);
    expect(slices).toHaveLength(9); // 8 หมวด + อื่นๆ
    expect(slices.at(-1)).toMatchObject({ key: "other", name: "อื่นๆ", amount: 20, colorSlot: null });
  });

  it("ไม่มีรายจ่าย → array ว่าง", () => {
    expect(groupExpensesByCategory([tx("income", 100, "2026-11-01")], categories)).toEqual([]);
  });
});

describe("groupByMonth", () => {
  it("จัดกลุ่มตามเดือน เดือนที่ไม่มีรายการได้ 0 และไม่นับรายการนอกช่วง", () => {
    const months = lastNMonths("2026-11", 3);
    expect(
      groupByMonth(
        [
          tx("income", 1000, "2026-09-15"),
          tx("expense", 300, "2026-09-30"),
          tx("expense", 200, "2026-11-01"),
          tx("expense", 999, "2026-08-31"), // นอกช่วง
        ],
        months,
      ),
    ).toEqual([
      { month: "2026-09", label: "ก.ย. 69", income: 1000, expense: 300 },
      { month: "2026-10", label: "ต.ค. 69", income: 0, expense: 0 },
      { month: "2026-11", label: "พ.ย. 69", income: 0, expense: 200 },
    ]);
  });
});

describe("เดือน", () => {
  it("shiftMonth ข้ามปีได้", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
  });

  it("lastNMonths คืน 6 เดือนเรียงเก่า → ใหม่ ข้ามปี", () => {
    expect(lastNMonths("2026-03", 6)).toEqual(["2025-10", "2025-11", "2025-12", "2026-01", "2026-02", "2026-03"]);
  });

  it("monthRange คืนวันแรกของเดือนและของเดือนถัดไป", () => {
    expect(monthRange("2026-12")).toEqual({ start: "2026-12-01", end: "2027-01-01" });
  });

  it.each([
    [undefined, "2026-11"],
    ["2026-05", "2026-05"],
    [["2026-04", "2026-03"], "2026-04"],
    ["2026-13", "2026-11"],
    ["abc", "2026-11"],
    ["2027-01", "2026-11"], // อนาคต → เดือนปัจจุบัน
  ])("resolveMonth(%j) → %s", (param, expected) => {
    expect(resolveMonth(param, "2026-11")).toBe(expected);
  });
});

// เวลาไทย = UTC+7 → เที่ยงคืนไทยคือ 17:00 UTC ของวันก่อน
describe("currentYearMonth — ตามเวลา Asia/Bangkok", () => {
  it("วันนี้ 29 พ.ย. 2026 → 2026-11 (ไม่ใช่ 2026-10)", () => {
    expect(currentYearMonth(new Date("2026-11-29T11:58:00Z"))).toBe("2026-11");
  });

  it.each([
    ["ต้นเดือน: 1 พ.ย. 00:00 ไทย (ยังเป็น 31 ต.ค. ใน UTC)", "2026-10-31T17:00:00Z", "2026-11"],
    ["สิ้นเดือน: 31 ต.ค. 23:59:59 ไทย", "2026-10-31T16:59:59Z", "2026-10"],
    ["สิ้นเดือน: 30 พ.ย. 23:59:59 ไทย", "2026-11-30T16:59:59Z", "2026-11"],
    ["ต้นเดือนถัดไป: 1 ธ.ค. 00:00 ไทย", "2026-11-30T17:00:00Z", "2026-12"],
  ])("%s", (_label, iso, expected) => {
    expect(currentYearMonth(new Date(iso))).toBe(expected);
  });
});

describe("ธันวาคม → มกราคม ข้ามปี", () => {
  it("1 ม.ค. 2027 00:00 ไทย (= 31 ธ.ค. 2026 17:00 UTC) → 2027-01", () => {
    expect(currentYearMonth(new Date("2026-12-31T17:00:00Z"))).toBe("2027-01");
    expect(currentYearMonth(new Date("2026-12-31T16:59:59Z"))).toBe("2026-12");
  });

  it("ปุ่มเดือนก่อน/ถัดไป และช่วง query ข้ามปีถูกต้อง", () => {
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(monthRange("2026-12")).toEqual({ start: "2026-12-01", end: "2027-01-01" });
    expect(lastNMonths("2027-01", 6)).toEqual(["2026-08", "2026-09", "2026-10", "2026-11", "2026-12", "2027-01"]);
  });

  it("เดือนอนาคตข้ามปีถูกตัดเป็นเดือนปัจจุบัน", () => {
    expect(resolveMonth("2027-01", "2026-12")).toBe("2026-12");
    expect(resolveMonth("2026-12", "2027-01")).toBe("2026-12");
  });
});

describe("29 กุมภาพันธ์ (ปีอธิกสุรทิน 2028)", () => {
  it("29 ก.พ. ยังเป็นเดือนกุมภาพันธ์ และ 00:00 ไทยวันถัดไปเป็นมีนาคม", () => {
    expect(currentYearMonth(new Date("2028-02-28T17:00:00Z"))).toBe("2028-02"); // 29 ก.พ. 00:00 ไทย
    expect(currentYearMonth(new Date("2028-02-29T16:59:59Z"))).toBe("2028-02"); // 29 ก.พ. 23:59:59 ไทย
    expect(currentYearMonth(new Date("2028-02-29T17:00:00Z"))).toBe("2028-03"); // 1 มี.ค. 00:00 ไทย
  });

  it("ช่วง query ของ ก.พ. 2028 ครอบคลุมวันที่ 29 (end เป็นแบบไม่รวม)", () => {
    const { start, end } = monthRange("2028-02");
    expect({ start, end }).toEqual({ start: "2028-02-01", end: "2028-03-01" });
    expect("2028-02-29" >= start && "2028-02-29" < end).toBe(true);
    expect("2028-03-01" < end).toBe(false);
  });

  it("รายการวันที่ 29 ก.พ. ถูกนับในเดือน ก.พ. ทั้งการ์ดสรุปและกราฟแท่ง", () => {
    const leap = tx("expense", 99.5, "2028-02-29");
    expect(inMonth(leap, "2028-02")).toBe(true);
    expect(inMonth(leap, "2028-03")).toBe(false);
    const bars = groupByMonth([leap, tx("income", 10, "2028-03-01")], ["2028-02", "2028-03"]);
    expect(bars.map((b) => [b.month, b.income, b.expense])).toEqual([
      ["2028-02", 0, 99.5],
      ["2028-03", 10, 0],
    ]);
  });
});

describe("percentChange", () => {
  it("มากขึ้น/น้อยลง คิดเป็น % ของเดือนก่อน", () => {
    expect(percentChange(150, 100)).toEqual({ direction: "up", percent: 50 });
    expect(percentChange(75, 100)).toEqual({ direction: "down", percent: 25 });
  });
  it("เท่าเดิม (รวมทั้งสองเดือนเป็น 0)", () => {
    expect(percentChange(100, 100)).toEqual({ direction: "same", percent: 0 });
    expect(percentChange(0, 0)).toEqual({ direction: "same", percent: 0 });
  });
  it("เดือนก่อนเป็น 0 แต่เดือนนี้มี → เทียบ % ไม่ได้", () => {
    expect(percentChange(500, 0)).toEqual({ direction: "none", percent: 0 });
  });
  it("ยอดติดลบ (คงเหลือ) เทียบด้วยค่าสัมบูรณ์ของเดือนก่อน", () => {
    expect(percentChange(-50, -100)).toEqual({ direction: "up", percent: 50 });
    expect(percentChange(100, -100)).toEqual({ direction: "up", percent: 200 });
  });
  it("ไม่เพี้ยนจากทศนิยม float", () => {
    expect(percentChange(0.3, 0.1 + 0.2)).toEqual({ direction: "same", percent: 0 });
  });
});

describe("categorySlots", () => {
  it("เรียงตามชื่อ เฉพาะรายจ่าย — ตรงกับสีใน groupExpensesByCategory", () => {
    const cats = [
      { id: "b", name: "เดินทาง", type: "expense" as const },
      { id: "a", name: "อาหาร", type: "expense" as const },
      { id: "i", name: "เงินเดือน", type: "income" as const },
    ];
    const slots = categorySlots(cats);
    expect(slots.get("b")).toBe(0);
    expect(slots.get("a")).toBe(1);
    expect(slots.has("i")).toBe(false);
  });
});

describe("categorySlots กับสีที่ผู้ใช้เลือก", () => {
  const cats = [
    { id: "a", name: "กาแฟ", type: "expense" as const },
    { id: "b", name: "ข้าว", type: "expense" as const },
    { id: "c", name: "ค่าเช่า", type: "expense" as const },
    { id: "inc", name: "เงินเดือน", type: "income" as const },
  ];
  it("ไม่มีใครเลือกสี = เหมือนเดิม (ตามลำดับชื่อ) และรายรับไม่มีช่อง", () => {
    const m = categorySlots(cats);
    expect([m.get("a"), m.get("b"), m.get("c")]).toEqual([0, 1, 2]);
    expect(m.has("inc")).toBe(false);
  });
  it("หมวดที่เลือกสีได้ช่องที่เลือก โดยหมวดอื่นไม่เปลี่ยนสี", () => {
    const m = categorySlots(cats.map((c) => (c.id === "b" ? { ...c, color: "c6" } : c)));
    expect([m.get("a"), m.get("b"), m.get("c")]).toEqual([0, 6, 2]);
  });
  it("รายรับที่เลือกสีเองได้ช่อง; รหัสสีที่ไม่รู้จักถูกมองข้าม", () => {
    expect(categorySlots(cats.map((c) => (c.id === "inc" ? { ...c, color: "c4" } : c))).get("inc")).toBe(4);
    expect(categorySlots(cats.map((c) => (c.id === "a" ? { ...c, color: "red" } : c))).get("a")).toBe(0);
  });
  it("หมวดที่ 9+ ที่เลือกสีเองแล้วแสดงเป็นชิ้นของตัวเองในกราฟ ไม่ถูกรวมเป็น 'อื่นๆ'", () => {
    const many = Array.from({ length: 10 }, (_, i) => ({ id: `x${i}`, name: `หมวด${String(i).padStart(2, "0")}`, type: "expense" as const }));
    const withColor = many.map((c) => (c.id === "x9" ? { ...c, color: "c0" } : c));
    const txs = [{ type: "expense" as const, amount: 100, category_id: "x9", occurred_on: "2026-12-01" }];
    expect(groupExpensesByCategory(txs, many)[0].key).toBe("other");
    const s = groupExpensesByCategory(txs, withColor)[0];
    expect(s.key).toBe("x9");
    expect(s.colorSlot).toBe(0);
  });
});
