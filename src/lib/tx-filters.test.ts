import { describe, expect, it } from "vitest";

import {
  activeFilterCount,
  applyTxFilters,
  applyTxSort,
  dateRangeFor,
  describeFilters,
  EMPTY_FILTERS,
  escapeLike,
  isAmountSort,
  MAX_CATEGORIES,
  PAGE_SIZE,
  pageRange,
  parseTxFilters,
  resolveDateRange,
  sortOrder,
  subtractRows,
  sumRows,
  toSearchParams,
  totalPages,
} from "./tx-filters";

const CAT = "00000000-0000-4000-8000-000000000001";
const CAT2 = "00000000-0000-4000-8000-000000000002";

describe("parseTxFilters", () => {
  it("ไม่มีพารามิเตอร์ = ไม่มีตัวกรอง", () => {
    expect(parseTxFilters({})).toEqual(EMPTY_FILTERS);
    expect(parseTxFilters(new URLSearchParams(""))).toEqual(EMPTY_FILTERS);
  });

  it("อ่านค่าที่ถูกต้องครบทุกตัว", () => {
    const f = parseTxFilters({ q: " กาแฟ ", type: "expense", cat: `${CAT},none`, range: "custom", from: "2026-11-01", to: "2026-11-30", min: "10", max: "1,500.50", sort: "amount_desc", page: "3" });
    expect(f).toEqual({
      q: "กาแฟ",
      type: "expense",
      categories: [CAT, "none"],
      range: "custom",
      from: "2026-11-01",
      to: "2026-11-30",
      min: 10,
      max: 1500.5,
      sort: "amount_desc",
      page: 3,
    });
  });

  it("ค่าที่ผิดรูปแบบตกกลับค่าเริ่มต้น ไม่ throw", () => {
    const f = parseTxFilters({ type: "hack", cat: "not-a-uuid,<script>", range: "decade", from: "2026-02-31", to: "x", min: "-5", max: "abc", sort: "random", page: "-2" });
    expect(f).toEqual(EMPTY_FILTERS);
    expect(() => parseTxFilters({ q: ["a", "b"], page: ["2"], type: undefined })).not.toThrow();
  });

  it("หมวด: เก็บเฉพาะค่าที่ถูก ตัดซ้ำ ตัวพิมพ์ใหญ่เป็นเล็ก และจำกัดจำนวน", () => {
    expect(parseTxFilters({ cat: `bad,${CAT.toUpperCase()},${CAT},${CAT2}` }).categories).toEqual([CAT, CAT2]);
    const many = Array.from({ length: 40 }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`);
    expect(parseTxFilters({ cat: many.join(",") }).categories).toHaveLength(MAX_CATEGORIES);
  });

  it("จำนวนเงิน: รับทศนิยมไม่เกิน 2 ตำแหน่ง ไม่รับติดลบ/เกินขนาดคอลัมน์", () => {
    expect(parseTxFilters({ min: "0", max: "99.99" })).toMatchObject({ min: 0, max: 99.99 });
    expect(parseTxFilters({ min: "1.234" }).min).toBeNull();
    expect(parseTxFilters({ max: "99999999999" }).max).toBeNull();
  });

  it("พรีเซ็ตที่ไม่ใช่ custom ทิ้ง from/to; ไม่มี range แต่มีวันที่ = custom", () => {
    expect(parseTxFilters({ range: "month", from: "2026-01-01", to: "2026-01-31" })).toMatchObject({ range: "month", from: null, to: null });
    expect(parseTxFilters({ from: "2026-01-05" })).toMatchObject({ range: "custom", from: "2026-01-05", to: null });
  });

  it("from > to และ min > max สลับให้ถูก", () => {
    expect(parseTxFilters({ from: "2026-03-10", to: "2026-03-01" })).toMatchObject({ from: "2026-03-01", to: "2026-03-10" });
    expect(parseTxFilters({ min: "50", max: "5" })).toMatchObject({ min: 5, max: 50 });
  });

  it("ตัดคำค้นที่ยาวเกิน และรับ URLSearchParams / array", () => {
    expect(parseTxFilters({ q: "ก".repeat(300) }).q).toHaveLength(100);
    expect(parseTxFilters(new URLSearchParams("q=ชา&type=income&page=2"))).toMatchObject({ q: "ชา", type: "income", page: 2 });
    expect(parseTxFilters({ type: ["income", "expense"] }).type).toBe("income");
  });

  it("ไม่อ่าน user_id (หรือค่าแปลกปลอมอื่น) จาก URL", () => {
    const f = parseTxFilters({ user_id: "00000000-0000-4000-8000-0000000000aa", owner: "x" });
    expect(f).toEqual(EMPTY_FILTERS);
    expect(JSON.stringify(f)).not.toContain("0000aa");
  });

  it("legacy range=week ที่ไม่มีแล้ว → ไม่ตั้งช่วงวันที่", () => {
    expect(parseTxFilters({ range: "week" }).range).toBeNull();
  });
});

describe("dateRangeFor — พรีเซ็ตช่วงวันที่", () => {
  it("วันนี้", () => {
    expect(dateRangeFor("today", "2026-12-05")).toEqual({ from: "2026-12-05", to: "2026-12-05" });
  });

  it("7 วันล่าสุด = วันนี้ย้อนหลัง 7 วันรวมวันนี้", () => {
    expect(dateRangeFor("last7", "2026-12-05")).toEqual({ from: "2026-11-29", to: "2026-12-05" });
  });

  it("7 วันล่าสุดข้ามเดือน ข้ามปี และ ก.พ. ปีอธิกสุรทิน", () => {
    expect(dateRangeFor("last7", "2027-01-03")).toEqual({ from: "2026-12-28", to: "2027-01-03" });
    expect(dateRangeFor("last7", "2028-03-02")).toEqual({ from: "2028-02-25", to: "2028-03-02" }); // มี 29 ก.พ.
    expect(dateRangeFor("last7", "2027-03-02")).toEqual({ from: "2027-02-24", to: "2027-03-02" });
  });

  it("เดือนนี้: ธ.ค. จบที่ 31 และ ก.พ. ตามปี", () => {
    expect(dateRangeFor("month", "2026-12-05")).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(dateRangeFor("month", "2028-02-10")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
    expect(dateRangeFor("month", "2027-02-10")).toEqual({ from: "2027-02-01", to: "2027-02-28" });
  });

  it("เดือนที่แล้ว: ม.ค. → ธ.ค. ของปีก่อน (เลขเดือน 1–12 ไม่ใช่ 0-based)", () => {
    expect(dateRangeFor("lastmonth", "2027-01-15")).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(dateRangeFor("lastmonth", "2026-12-05")).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(dateRangeFor("lastmonth", "2026-03-31")).toEqual({ from: "2026-02-01", to: "2026-02-28" });
    expect(dateRangeFor("lastmonth", "2028-03-01")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
  });

  it("เดือนที่แล้วของ ธ.ค. ต้องเป็น พ.ย. (บั๊ก getMonth ที่เริ่มที่ 0 จะได้ ธ.ค. หรือ ต.ค.)", () => {
    const r = dateRangeFor("lastmonth", "2026-12-31");
    expect(r.from.slice(0, 7)).toBe("2026-11");
    expect(r.to.slice(0, 7)).toBe("2026-11");
  });

  it("ปีนี้ = 1 ม.ค. – 31 ธ.ค. ของปีปัจจุบัน (รวมวันต้นปี/ปลายปี)", () => {
    expect(dateRangeFor("year", "2026-12-31")).toEqual({ from: "2026-01-01", to: "2026-12-31" });
    expect(dateRangeFor("year", "2027-01-01")).toEqual({ from: "2027-01-01", to: "2027-12-31" });
    expect(dateRangeFor("year", "2028-06-15")).toEqual({ from: "2028-01-01", to: "2028-12-31" });
  });
});

describe("resolveDateRange", () => {
  it("custom ใช้ from/to (ปล่อยว่างด้านใดด้านหนึ่งได้)", () => {
    expect(resolveDateRange({ ...EMPTY_FILTERS, range: "custom", from: "2026-01-02", to: null }, "2026-12-05")).toEqual({ from: "2026-01-02", to: null });
  });
  it("พรีเซ็ตคำนวณจากวันนี้ และไม่มี range = ไม่จำกัด", () => {
    expect(resolveDateRange({ ...EMPTY_FILTERS, range: "year" }, "2026-12-05")).toEqual({ from: "2026-01-01", to: "2026-12-31" });
    expect(resolveDateRange(EMPTY_FILTERS, "2026-12-05")).toEqual({ from: null, to: null });
  });
});

describe("toSearchParams", () => {
  it("ไปกลับ (round trip) ได้ค่าเดิม และไม่ใส่ค่าว่าง/ค่าเริ่มต้น", () => {
    expect(toSearchParams(EMPTY_FILTERS).toString()).toBe("");
    const f = parseTxFilters({ q: "ชา", type: "income", cat: `${CAT},${CAT2}`, range: "last7", min: "5", sort: "amount_asc", page: "2" });
    expect(parseTxFilters(toSearchParams(f))).toEqual(f);
  });
  it("from/to ใส่เฉพาะโหมดกำหนดเอง", () => {
    expect(toSearchParams({ ...EMPTY_FILTERS, range: "month", from: "2026-01-01", to: "2026-01-31" }).toString()).toBe("range=month");
    expect(toSearchParams({ ...EMPTY_FILTERS, range: "custom", from: "2026-01-01", to: null }).toString()).toBe("range=custom&from=2026-01-01");
  });
  it("sort เริ่มต้นและหน้า 1 ไม่ถูกใส่", () => {
    expect(toSearchParams({ ...EMPTY_FILTERS, sort: "date_desc", page: 1 }).toString()).toBe("");
    expect(toSearchParams({ ...EMPTY_FILTERS, sort: "date_asc", page: 4 }).toString()).toBe("sort=date_asc&page=4");
  });
});

describe("activeFilterCount", () => {
  it("นับเป็นกลุ่ม ไม่นับ sort/page", () => {
    expect(activeFilterCount({ ...EMPTY_FILTERS, sort: "amount_desc", page: 9 })).toBe(0);
    expect(activeFilterCount({ ...EMPTY_FILTERS, q: "x", categories: [CAT, CAT2], min: 1, max: 2 })).toBe(3);
    expect(activeFilterCount({ ...EMPTY_FILTERS, range: "custom" })).toBe(0); // เลือกกำหนดเองแต่ยังไม่ใส่วัน
  });
});

describe("escapeLike", () => {
  it("escape % _ \\ ให้ค้นเป็นข้อความตรงๆ", () => {
    expect(escapeLike("50%_off\\")).toBe("50\\%\\_off\\\\");
    expect(escapeLike("กาแฟ")).toBe("กาแฟ");
  });
  it("ผู้ใช้ใส่ wildcard ล้วนๆ ก็ไม่กลายเป็น wildcard", () => {
    expect(escapeLike("%")).toBe("\\%");
    expect(escapeLike("_")).toBe("\\_");
    expect(escapeLike("%%__")).toBe("\\%\\%\\_\\_");
  });
});

type Call = [string, ...unknown[]];
function fake() {
  const calls: Call[] = [];
  const b: Record<string, (...a: unknown[]) => unknown> = {};
  for (const m of ["eq", "in", "is", "or", "gte", "lte", "ilike", "order"]) b[m] = (...a) => (calls.push([m, ...a]), b);
  return { b, calls };
}

describe("applyTxFilters", () => {
  it("ไม่มีตัวกรอง = ไม่เรียกอะไรเลย", () => {
    const { b, calls } = fake();
    applyTxFilters(b, EMPTY_FILTERS, "2026-12-05");
    expect(calls).toEqual([]);
  });

  it("แปลงทุกตัวกรองเป็นเงื่อนไข query (escape คำค้น)", () => {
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

  it("หลายหมวด → in(...)", () => {
    const { b, calls } = fake();
    applyTxFilters(b, { ...EMPTY_FILTERS, categories: [CAT, CAT2] }, "2026-12-05");
    expect(calls).toEqual([["in", "category_id", [CAT, CAT2]]]);
  });

  it("หมวด none อย่างเดียว → category_id is null", () => {
    const { b, calls } = fake();
    applyTxFilters(b, { ...EMPTY_FILTERS, categories: ["none"] }, "2026-12-05");
    expect(calls).toEqual([["is", "category_id", null]]);
  });

  it("none ร่วมกับหมวดอื่น → or(is null, in (...))", () => {
    const { b, calls } = fake();
    applyTxFilters(b, { ...EMPTY_FILTERS, categories: [CAT, "none", CAT2] }, "2026-12-05");
    expect(calls).toEqual([["or", `category_id.is.null,category_id.in.(${CAT},${CAT2})`]]);
  });

  it("ค่าหมวดที่ผ่านการ parse แล้วไม่มีอักขระที่ใช้แทรก filter ของ PostgREST", () => {
    const { b, calls } = fake();
    const f = parseTxFilters({ cat: `none,${CAT},x),user_id.neq.${CAT2}` });
    applyTxFilters(b, f, "2026-12-05");
    expect(calls).toEqual([["or", `category_id.is.null,category_id.in.(${CAT})`]]);
  });
});

describe("เรียงลำดับ", () => {
  it("ทุกแบบลงท้ายด้วย id เพื่อให้แบ่งหน้าแล้วลำดับคงที่", () => {
    for (const s of ["date_desc", "date_asc", "amount_desc", "amount_asc"] as const) {
      expect(sortOrder(s).at(-1)).toEqual({ column: "id", ascending: true });
    }
  });
  it("วันที่ใหม่→เก่า / เก่า→ใหม่", () => {
    expect(sortOrder("date_desc")[0]).toEqual({ column: "occurred_on", ascending: false });
    expect(sortOrder("date_asc")[0]).toEqual({ column: "occurred_on", ascending: true });
  });
  it("จำนวนเงินมาก→น้อย / น้อย→มาก แล้วค่อยเรียงวันใหม่ก่อน", () => {
    expect(sortOrder("amount_desc").slice(0, 2)).toEqual([
      { column: "amount", ascending: false },
      { column: "occurred_on", ascending: false },
    ]);
    expect(sortOrder("amount_asc")[0]).toEqual({ column: "amount", ascending: true });
  });
  it("applyTxSort เรียก order ตามลำดับ", () => {
    const { b, calls } = fake();
    applyTxSort(b, "amount_desc");
    expect(calls.map((c) => c[1])).toEqual(["amount", "occurred_on", "created_at", "id"]);
  });
  it("isAmountSort", () => {
    expect(isAmountSort("amount_asc")).toBe(true);
    expect(isAmountSort("date_asc")).toBe(false);
  });
});

describe("แบ่งหน้า", () => {
  it("pageRange เป็นช่วง 0-based รวมปลาย", () => {
    expect(pageRange(1)).toEqual({ from: 0, to: PAGE_SIZE - 1 });
    expect(pageRange(3, 10)).toEqual({ from: 20, to: 29 });
    expect(pageRange(0, 10)).toEqual({ from: 0, to: 9 }); // กันค่าต่ำกว่า 1
  });
  it("totalPages อย่างน้อย 1 หน้า และปัดขึ้น", () => {
    expect(totalPages(0)).toBe(1);
    expect(totalPages(PAGE_SIZE)).toBe(1);
    expect(totalPages(PAGE_SIZE + 1)).toBe(2);
    expect(totalPages(101, 10)).toBe(11);
  });
});

describe("describeFilters (ป้ายตัวกรอง)", () => {
  const names = new Map([[CAT, "อาหาร"]]);

  it("ไม่มีตัวกรอง = ไม่มีป้าย (sort ไม่ใช่ตัวกรอง)", () => {
    expect(describeFilters({ ...EMPTY_FILTERS, sort: "amount_desc" }, names)).toEqual([]);
  });

  it("แต่ละป้ายลบตัวกรองของตัวเองได้", () => {
    const f = parseTxFilters({ q: "ชา", type: "expense", cat: `${CAT},none`, range: "today", min: "10" });
    const chips = describeFilters(f, names);
    expect(chips.map((c) => c.label)).toEqual(["ค้นหา “ชา”", "รายจ่าย", "อาหาร", "ไม่ระบุหมวดหมู่", "วันนี้", expect.stringContaining("ตั้งแต่")]);
    expect(chips.find((c) => c.key === `cat:${CAT}`)?.clear).toEqual({ categories: ["none"] });
    expect(chips.find((c) => c.key === "range")?.clear).toEqual({ range: null, from: null, to: null });
  });

  it("ช่วงวันที่เอง / ช่วงจำนวนเงินแสดงทั้งสองด้าน", () => {
    const f = parseTxFilters({ from: "2026-11-01", to: "2026-11-30", min: "10", max: "20" });
    const labels = describeFilters(f, names).map((c) => c.label);
    expect(labels[0]).toContain("–");
    expect(labels[1]).toContain("–");
  });

  it("หมวดที่ไม่รู้จัก (ถูกลบ) ไม่ทำให้พัง", () => {
    expect(describeFilters({ ...EMPTY_FILTERS, categories: [CAT2] }, names)[0].label).toBe("หมวดที่ถูกลบ");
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
