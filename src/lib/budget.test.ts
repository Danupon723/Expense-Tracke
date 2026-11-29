import { describe, expect, it } from "vitest";

import { budgetUsage, buildBudgetRows, formatBudgetPercent } from "./budget";
import { budgetInputSchema } from "./validation/budget";

describe("budgetUsage — เปอร์เซ็นต์และสถานะ", () => {
  it.each([
    // spent, budget, percent, status
    [0, 1000, 0, "ok"],
    [500, 1000, 50, "ok"],
    [799.99, 1000, 79.999, "ok"], // ยังไม่ถึง 80
    [800, 1000, 80, "warning"], // ถึง 80% พอดี → เตือน
    [999.99, 1000, 99.999, "warning"],
    [1000, 1000, 100, "warning"], // ใช้ครบพอดี ยังไม่ "เกิน"
    [1000.01, 1000, 100.001, "over"],
    [1500, 1000, 150, "over"],
  ] as const)("ใช้ %d จากงบ %d → %d%% (%s)", (spent, budget, percent, status) => {
    const u = budgetUsage(spent, budget);
    expect(u.percent).toBeCloseTo(percent, 6);
    expect(u.status).toBe(status);
  });

  it("เหลือ/เกินเท่าไร และแถบไม่ยาวเกิน 100%", () => {
    expect(budgetUsage(300, 1000)).toMatchObject({ remaining: 700, barPercent: 30 });
    expect(budgetUsage(1250.5, 1000)).toMatchObject({ remaining: -250.5, barPercent: 100 });
  });

  it("ไม่มีปัญหาทศนิยม float (0.1 + 0.2 จากงบ 0.3 = 100% พอดี ไม่ใช่เกิน)", () => {
    const u = budgetUsage(0.1 + 0.2, 0.3);
    expect(u.percent).toBe(100);
    expect(u.status).toBe("warning");
    expect(u.remaining).toBe(0);
  });

  it("รับ amount เป็น string จากฐานข้อมูล (numeric)", () => {
    expect(budgetUsage("850.00", "1000.00").status).toBe("warning");
  });

  it("งบ 0 หรือติดลบไม่ถูกต้อง", () => {
    expect(() => budgetUsage(10, 0)).toThrow();
    expect(() => budgetUsage(10, -5)).toThrow();
  });
});

describe("formatBudgetPercent", () => {
  it.each([
    [0, "0%"],
    [0.4, "<1%"],
    [79.99, "79%"], // ปัดลง: ไม่ให้แสดง 80% ขณะที่สถานะยังปกติ
    [80, "80%"],
    [150.7, "150%"],
    [1234, "1,234%"],
  ])("%d → %s", (p, text) => {
    expect(formatBudgetPercent(p)).toBe(text);
  });
});

describe("buildBudgetRows", () => {
  const FOOD = "00000000-0000-4000-8000-000000000001";
  const TRAVEL = "00000000-0000-4000-8000-000000000002";
  const SHOP = "00000000-0000-4000-8000-000000000003";
  const categories = [
    { id: FOOD, name: "อาหาร" },
    { id: TRAVEL, name: "เดินทาง" },
    { id: SHOP, name: "ช้อปปิ้ง" },
  ];

  it("รวมเฉพาะรายจ่ายของหมวดนั้น และเรียง เกินงบ → ใกล้เต็ม → ปกติ", () => {
    const rows = buildBudgetRows(
      [
        { id: "b1", category_id: FOOD, amount: 3000 },
        { id: "b2", category_id: TRAVEL, amount: 1000 },
        { id: "b3", category_id: SHOP, amount: "2000.00" },
      ],
      [
        { type: "expense", amount: 1000, category_id: FOOD },
        { type: "expense", amount: 500, category_id: FOOD },
        { type: "income", amount: 99999, category_id: FOOD }, // รายรับไม่นับ
        { type: "expense", amount: 1200, category_id: TRAVEL },
        { type: "expense", amount: 1700, category_id: SHOP },
        { type: "expense", amount: 50, category_id: null }, // ไม่มีหมวด ไม่นับ
      ],
      categories,
    );
    expect(rows.map((r) => [r.name, r.spent, r.status, r.remaining])).toEqual([
      ["เดินทาง", 1200, "over", -200],
      ["ช้อปปิ้ง", 1700, "warning", 300],
      ["อาหาร", 1500, "ok", 1500],
    ]);
  });

  it("หมวดที่ตั้งงบแต่ยังไม่มีรายจ่าย = ใช้ไป 0", () => {
    const [row] = buildBudgetRows([{ id: "b1", category_id: FOOD, amount: 500 }], [], categories);
    expect(row).toMatchObject({ spent: 0, percent: 0, status: "ok", remaining: 500 });
  });
});

describe("budgetInputSchema", () => {
  const FOOD = "00000000-0000-4000-8000-000000000001";

  it("รับงบที่ถูกต้อง (มีคอมมาได้)", () => {
    expect(budgetInputSchema.parse({ categoryId: FOOD, amount: "5,000" })).toEqual({ categoryId: FOOD, amount: 5000 });
  });

  it.each([
    ["0", "จำนวนเงินต้องมากกว่า 0"],
    ["", "กรุณากรอกจำนวนเงิน"],
    ["1.234", "จำนวนเงินต้องเป็นตัวเลข และมีทศนิยมไม่เกิน 2 ตำแหน่ง"],
  ])("ปฏิเสธงบ %j", (amount, message) => {
    const r = budgetInputSchema.safeParse({ categoryId: FOOD, amount });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe(message);
  });

  it("ปฏิเสธหมวดที่ไม่ใช่ uuid", () => {
    expect(budgetInputSchema.safeParse({ categoryId: "food", amount: "100" }).success).toBe(false);
  });
});
