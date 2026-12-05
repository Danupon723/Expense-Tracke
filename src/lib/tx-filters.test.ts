import { describe, expect, it } from "vitest";

import {
  activeFilterCount,
  applyTxFilters,
  dateRangeFor,
  EMPTY_FILTERS,
  escapeLike,
  parseTxFilters,
  resolveDateRange,
  subtractRows,
  sumRows,
  toSearchParams,
} from "./tx-filters";

const CAT = "00000000-0000-4000-8000-000000000001";

describe("parseTxFilters", () => {
  it("ไม่มีพารามิเตอร์ = ไม่มีตัวกรอง", () => {
    expect(parseTxFilters({})).toEqual(EMPTY_FILTERS);
    expect(activeFilterCount(parseTxFilters({}))).toBe(0);
  });

  it("อ่านค่าที่ถูกต้องครบทุกตัว", () => {
    const f = parseTxFilters({ q: "  กาแฟ ", type: "expense", cat: CAT, range: "custom", from: "2026-12-01", to: "2026-12-05", min: "10", max: "1,000.50" });
    expect(f).toEqual({ q: "กาแฟ", type: "expense", category: CAT, range: "custom", from: "2026-12-01", to: "2026-12-05", min: 10, max: 1000.5 });
    expect(activeFilterCount(f)).toBe(5);
  });

  it("ค่าที่ผิดรูปแบบถูกมองข้าม ไม่ throw", () => {
    const f = parseTxFilters({ type: "transfer", cat: "not-a-uuid", range: "forever", from: "2026-02-30", min: "-5", max: "abc" });
    expect(f).toEqual(EMPTY_FILTERS);
  });

  it("cat=none = ไม่ระบุหมวด", () => {
    expect(parseTxFilters({ cat: "none" }).category).toBe("none");
  });

  it("พรีเซ็ตที่ไม่ใช่ custom ทิ้ง from/to; ไม่มี range แต่มี from → custom", () => {
    expect(parseTxFilters({ range: "month", from: "2026-01-01" })).toMatchObject({ range: "month", from: null, to: null });
    expect(parseTxFilters({ from: "2026-01-01" })).toMatchObject({ range: "custom", from: "2026-01-01" });
  });

  it("from > to และ min > max สลับให้ถูก", () => {
    const f = parseTxFilters({ from: "2026-12-10", to: "2026-12-01", min: "500", max: "100" });
    expect(f).toMatchObject({ from: "2026-12-01", to: "2026-12-10", min: 100, max: 500 });
  });

  it("ตัดคำค้นที่ยาวเกิน และรับ URLSearchParams / array", () => {
    expect(parseTxFilters({ q: "ก".repeat(500) }).q).toHaveLength(100);
    expect(parseTxFilters(new URLSearchParams("q=a&type=income")).type).toBe("income");
    expect(parseTxFilters({ q: ["x", "y"] }).q).toBe("x");
  });
});

describe("dateRangeFor", () => {
  it("วันนี้", () => {
    expect(dateRangeFor("today", "2026-12-05")).toEqual({ from: "2026-12-05", to: "2026-12-05" });
  });
  it("สัปดาห์นี้ = จันทร์–อาทิตย์ (5 ธ.ค. 2026 เป็นวันเสาร์)", () => {
    expect(dateRangeFor("week", "2026-12-05")).toEqual({ from: "2026-11-30", to: "2026-12-06" });
    expect(dateRangeFor("week", "2026-11-30")).toEqual({ from: "2026-11-30", to: "2026-12-06" }); // วันจันทร์
    expect(dateRangeFor("week", "2026-12-06")).toEqual({ from: "2026-11-30", to: "2026-12-06" }); // วันอาทิตย์
  });
  it("เดือนนี้ / เดือนก่อน (รวมข้ามปีและ ก.พ. อธิกสุรทิน)", () => {
    expect(dateRangeFor("month", "2026-12-05")).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(dateRangeFor("lastmonth", "2026-12-05")).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(dateRangeFor("lastmonth", "2027-01-15")).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(dateRangeFor("lastmonth", "2028-03-10")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
  });
});

describe("resolveDateRange", () => {
  it("custom ใช้ from/to (ปล่อยว่างด้านใดด้านหนึ่งได้)", () => {
    expect(resolveDateRange({ ...EMPTY_FILTERS, range: "custom", from: "2026-12-01" }, "2026-12-05")).toEqual({ from: "2026-12-01", to: null });
  });
  it("ไม่มี range = ไม่จำกัด", () => {
    expect(resolveDateRange(EMPTY_FILTERS, "2026-12-05")).toEqual({ from: null, to: null });
  });
});

describe("toSearchParams", () => {
  it("ไปกลับ (round trip) ได้ค่าเดิม และไม่ใส่ค่าว่าง", () => {
    const f = parseTxFilters({ q: "ข้าว", type: "expense", range: "week", min: "50" });
    expect(toSearchParams(f).toString()).toBe("q=%E0%B8%82%E0%B9%89%E0%B8%B2%E0%B8%A7&type=expense&range=week&min=50");
    expect(parseTxFilters(toSearchParams(f))).toEqual(f);
    expect(toSearchParams(EMPTY_FILTERS).toString()).toBe("");
  });
  it("from/to ใส่เฉพาะโหมดกำหนดเอง", () => {
    const f = parseTxFilters({ range: "custom", from: "2026-12-01", to: "2026-12-05" });
    expect(toSearchParams(f).get("from")).toBe("2026-12-01");
  });
});

describe("escapeLike", () => {
  it("escape % _ \\ ให้ค้นเป็นข้อความตรงๆ", () => {
    expect(escapeLike("50%_off\\")).toBe("50\\%\\_off\\\\");
    expect(escapeLike("กาแฟ")).toBe("กาแฟ");
  });
});

describe("applyTxFilters", () => {
  function fake() {
    const calls: [string, ...unknown[]][] = [];
    const b: Record<string, (...a: unknown[]) => unknown> = {};
    for (const m of ["eq", "is", "gte", "lte", "ilike"]) b[m] = (...a) => (calls.push([m, ...a]), b);
    return { b, calls };
  }

  it("ไม่มีตัวกรอง = ไม่เรียกอะไรเลย", () => {
    const { b, calls } = fake();
    applyTxFilters(b, EMPTY_FILTERS, "2026-12-05");
    expect(calls).toEqual([]);
  });

  it("แปลงทุกตัวกรองเป็นเงื่อนไข query", () => {
    const { b, calls } = fake();
    const f = parseTxFilters({ q: "50%", type: "expense", cat: CAT, range: "month", min: "10", max: "99.5" });
    expect(applyTxFilters(b, f, "2026-12-05")).toBe(b); // คืน builder เดิม ต่อได้
    expect(calls).toEqual([
      ["ilike", "note", "%50\\%%"],
      ["eq", "type", "expense"],
      ["eq", "category_id", CAT],
      ["gte", "occurred_on", "2026-12-01"],
      ["lte", "occurred_on", "2026-12-31"],
      ["gte", "amount", 10],
      ["lte", "amount", 99.5],
    ]);
  });

  it("หมวด none → category_id is null", () => {
    const { b, calls } = fake();
    applyTxFilters(b, { ...EMPTY_FILTERS, category: "none" }, "2026-12-05");
    expect(calls).toEqual([["is", "category_id", null]]);
  });
});

describe("sumRows / subtractRows", () => {
  const rows = [
    { type: "income" as const, amount: 1000.1 },
    { type: "expense" as const, amount: "0.2" },
    { type: "expense" as const, amount: 0.1 },
  ];
  it("รวมเป็นสตางค์ ไม่เพี้ยน", () => {
    expect(sumRows(rows)).toEqual({ count: 3, income: 1000.1, expense: 0.3 });
    expect(sumRows([])).toEqual({ count: 0, income: 0, expense: 0 });
  });
  it("หักรายการที่รอลบออกจากยอดรวม", () => {
    expect(subtractRows(sumRows(rows), [rows[1]])).toEqual({ count: 2, income: 1000.1, expense: 0.1 });
  });
  it("count ไม่ติดลบ", () => {
    expect(subtractRows({ count: 0, income: 0, expense: 0 }, [])).toEqual({ count: 0, income: 0, expense: 0 });
    expect(subtractRows({ count: 1, income: 0, expense: 5 }, [{ type: "expense", amount: 5 }, { type: "expense", amount: 0 }]).count).toBe(0);
  });
});
