import { describe, expect, it } from "vitest";

import {
  buildTransactionsCsv,
  csvFilename,
  csvFilteredFilename,
  escapeCsvField,
  neutralizeFormula,
  UTF8_BOM,
  type CsvTransaction,
} from "./csv";

const FOOD = "00000000-0000-4000-8000-000000000001";
const names = new Map([[FOOD, "อาหาร"]]);

const tx = (over: Partial<CsvTransaction> = {}): CsvTransaction => ({
  type: "expense",
  amount: 1234.5,
  category_id: FOOD,
  note: null,
  occurred_on: "2026-11-29",
  ...over,
});

/** ตัด BOM และแยกบรรทัด (ไม่สนบรรทัดว่างท้ายไฟล์) */
const body = (csv: string) => csv.slice(UTF8_BOM.length).replace(/\r\n$/, "");

describe("buildTransactionsCsv", () => {
  it("ขึ้นต้นด้วย BOM, หัวตารางภาษาไทย, ขึ้นบรรทัดด้วย CRLF", () => {
    const csv = buildTransactionsCsv([tx()], names);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(body(csv).split("\r\n")).toEqual([
      "วันที่,ประเภท,หมวดหมู่,จำนวนเงิน,บันทึก",
      "2026-11-29,รายจ่าย,อาหาร,1234.50,",
    ]);
  });

  it("รายรับ, ไม่มีหมวด, จำนวนเงินเป็น string จากฐานข้อมูล", () => {
    const csv = buildTransactionsCsv([tx({ type: "income", category_id: null, amount: "30000" })], names);
    expect(body(csv).split("\r\n")[1]).toBe("2026-11-29,รายรับ,ไม่ระบุหมวดหมู่,30000.00,");
  });

  it("หมวดที่ถูกลบไปแล้ว (ไม่มีชื่อใน map) แสดงเป็น 'ไม่ระบุหมวดหมู่'", () => {
    const csv = buildTransactionsCsv([tx({ category_id: "deleted" })], names);
    expect(body(csv)).toContain(",ไม่ระบุหมวดหมู่,");
  });

  it("บันทึกที่มีจุลภาค → ครอบด้วย \"", () => {
    const csv = buildTransactionsCsv([tx({ note: "ข้าว, น้ำ" })], names);
    expect(body(csv).split("\r\n")[1]).toBe('2026-11-29,รายจ่าย,อาหาร,1234.50,"ข้าว, น้ำ"');
  });

  it("บันทึกที่มีเครื่องหมายคำพูด → \" กลายเป็น \"\"", () => {
    const csv = buildTransactionsCsv([tx({ note: 'ร้าน "ป้าแดง"' })], names);
    expect(body(csv)).toContain(',"ร้าน ""ป้าแดง"""');
  });

  it("บันทึกที่ขึ้นบรรทัดใหม่ → อยู่ในเซลล์เดียว (ครอบด้วย \") ไม่แตกเป็นแถวใหม่", () => {
    const csv = buildTransactionsCsv([tx({ note: "บรรทัด 1\nบรรทัด 2" }), tx({ note: "CRLF\r\nด้วย" })], names);
    expect(body(csv)).toContain(',"บรรทัด 1\nบรรทัด 2"');
    expect(body(csv)).toContain(',"CRLF\r\nด้วย"');
    // แถวจริง (ไม่นับ CRLF ที่อยู่ในเครื่องหมายคำพูด) = หัว + 2 แถว
    expect(body(csv).replace(/"[^"]*"/g, "").split("\r\n")).toHaveLength(3);
  });
});

describe("กัน CSV injection", () => {
  it.each(["=SUM(A1:A9)", "+1+1", "-2+3", "@cmd", "\t=1", "\r=1"])("%j ถูกเติม ' นำหน้า", (value) => {
    expect(neutralizeFormula(value)).toBe(`'${value}`);
  });

  it("ค่าปกติไม่ถูกแก้ (รวมถึงอักขระพิเศษที่อยู่กลางข้อความ)", () => {
    for (const v of ["ข้าว", "a=b", "1+1", "email@x.com", ""]) expect(neutralizeFormula(v)).toBe(v);
  });

  it("ใช้กับทั้งบันทึกและชื่อหมวด และ escape ต่อได้ถ้ามีจุลภาค", () => {
    const evil = new Map([[FOOD, "=HYPERLINK(\"http://x\",\"คลิก\")"]]);
    const row = body(buildTransactionsCsv([tx({ note: "-1,+2" })], evil)).split("\r\n")[1];
    expect(row).toBe(`2026-11-29,รายจ่าย,"'=HYPERLINK(""http://x"",""คลิก"")",1234.50,"'-1,+2"`);
  });
});

describe("escapeCsvField", () => {
  it("ไม่ครอบค่าที่ไม่ต้อง escape", () => {
    expect(escapeCsvField("ธรรมดา")).toBe("ธรรมดา");
  });
});

describe("csvFilteredFilename", () => {
  it("ใส่วันที่ส่งออกในชื่อไฟล์", () => {
    expect(csvFilteredFilename("2026-12-05")).toBe("expense-filtered-2026-12-05.csv");
  });
});

describe("csvFilename", () => {
  it("ตามเดือน หรือทั้งหมด", () => {
    expect(csvFilename("2026-11")).toBe("expense-2026-11.csv");
    expect(csvFilename(null)).toBe("expense-all.csv");
  });
});
