import { describe, expect, it } from "vitest";

import { dayLabel, groupByDay } from "./group-days";

describe("dayLabel", () => {
  it("วันนี้ / เมื่อวาน", () => {
    expect(dayLabel("2026-12-05", "2026-12-05")).toBe("วันนี้");
    expect(dayLabel("2026-12-04", "2026-12-05")).toBe("เมื่อวาน");
  });
  it("ข้ามเดือน/ปี: เมื่อวานของ 1 ม.ค. คือ 31 ธ.ค.", () => {
    expect(dayLabel("2026-12-31", "2027-01-01")).toBe("เมื่อวาน");
  });
  it("วันอื่นมีชื่อวัน + วันที่พุทธศักราช", () => {
    const label = dayLabel("2026-12-03", "2026-12-05");
    expect(label).toContain("3");
    expect(label).toContain("2569");
    expect(label.startsWith("วัน")).toBe(true);
  });
});

describe("groupByDay", () => {
  const tx = (date: string, type: "income" | "expense", amount: number) => ({ occurred_on: date, type, amount });

  it("รวมยอดต่อวันและคงลำดับวันใหม่→เก่า", () => {
    const groups = groupByDay(
      [tx("2026-12-05", "expense", 65), tx("2026-12-05", "income", 1000), tx("2026-12-04", "expense", 0.1), tx("2026-12-04", "expense", 0.2)],
      "2026-12-05",
    );
    expect(groups.map((g) => g.date)).toEqual(["2026-12-05", "2026-12-04"]);
    expect(groups[0]).toMatchObject({ label: "วันนี้", income: 1000, expense: 65, net: 935 });
    expect(groups[1]).toMatchObject({ label: "เมื่อวาน", expense: 0.3, net: -0.3 }); // 0.1+0.2 ไม่เพี้ยน
    expect(groups[0].items).toHaveLength(2);
  });

  it("รายการว่าง → ไม่มีกลุ่ม", () => {
    expect(groupByDay([], "2026-12-05")).toEqual([]);
  });

  it("รับ amount เป็น string (numeric จาก Postgres)", () => {
    expect(groupByDay([{ occurred_on: "2026-12-05", type: "income" as const, amount: "12.50" }], "2026-12-05")[0].income).toBe(12.5);
  });
});
