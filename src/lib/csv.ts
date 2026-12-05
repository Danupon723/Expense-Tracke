// สร้างไฟล์ CSV ของรายการ — pure function (ทดสอบได้) ใช้ฝั่ง server ใน Route Handler

import type { TransactionType } from "./validation/transaction";

/** BOM ของ UTF-8 — ให้ Excel รู้ว่าเป็น UTF-8 และแสดงภาษาไทยถูก */
export const UTF8_BOM = "﻿";

export const CSV_HEADERS = ["วันที่", "ประเภท", "หมวดหมู่", "จำนวนเงิน", "บันทึก"] as const;

const TYPE_LABEL: Record<TransactionType, string> = { income: "รายรับ", expense: "รายจ่าย" };

/**
 * ตัวอักษรที่ทำให้ Excel/Sheets ตีความเซลล์เป็นสูตร (CSV/formula injection)
 * = + - @ ตามที่กำหนด + Tab/CR ตามคำแนะนำของ OWASP
 */
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/** กันสูตร: ค่าข้อความที่ขึ้นต้นด้วยอักขระอันตรายจะถูกเติม ' นำหน้า */
export function neutralizeFormula(value: string): string {
  return FORMULA_PREFIX.test(value) ? `'${value}` : value;
}

/** escape ตาม RFC 4180: ครอบด้วย " ถ้ามี , " หรือขึ้นบรรทัดใหม่ และ " → "" */
export function escapeCsvField(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** ข้อความจากผู้ใช้: กันสูตรก่อน แล้วค่อย escape */
function textCell(value: string | null | undefined): string {
  return escapeCsvField(neutralizeFormula(value ?? ""));
}

export type CsvTransaction = {
  type: TransactionType;
  amount: number | string;
  category_id: string | null;
  note: string | null;
  occurred_on: string;
};

/** จำนวนเงินเป็นตัวเลขล้วน 2 ตำแหน่ง (เช่น 1234.50) — Excel นำไปบวก/กรองต่อได้ */
function amountCell(amount: number | string): string {
  const n = Number(amount);
  return Number.isFinite(n) ? n.toFixed(2) : "";
}

/**
 * สร้างเนื้อหา CSV (มี BOM, ขึ้นบรรทัดด้วย CRLF ตาม RFC 4180)
 * วันที่เป็น YYYY-MM-DD เพื่อให้เรียง/กรองใน Excel ได้ถูกต้อง
 */
export function buildTransactionsCsv(
  transactions: CsvTransaction[],
  categoryNames: Map<string, string>,
): string {
  const lines = [CSV_HEADERS.join(",")];
  for (const t of transactions) {
    const category = (t.category_id && categoryNames.get(t.category_id)) || "ไม่ระบุหมวดหมู่";
    lines.push(
      [
        t.occurred_on,
        TYPE_LABEL[t.type],
        textCell(category),
        amountCell(t.amount),
        textCell(t.note),
      ].join(","),
    );
  }
  return UTF8_BOM + lines.join("\r\n") + "\r\n";
}

/** ไฟล์ที่ส่งออกตามตัวกรอง → "expense-filtered-2026-12-05.csv" (วันที่ส่งออก ตามเวลาไทย) */
export function csvFilteredFilename(today: string): string {
  return `expense-filtered-${today}.csv`;
}

/** "2026-11" → "expense-2026-11.csv", ทั้งหมด → "expense-all.csv" */
export function csvFilename(month: string | null): string {
  return `expense-${month ?? "all"}.csv`;
}
