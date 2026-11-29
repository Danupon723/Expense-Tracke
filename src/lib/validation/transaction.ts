import { z } from "zod";

export const TRANSACTION_TYPES = ["income", "expense"] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const MAX_AMOUNT = 9_999_999_999.99; // ตรงกับ numeric(12,2)
export const MAX_NOTE_LENGTH = 500; // ตรงกับ check ใน 001_init.sql

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const AMOUNT = /^\d+(\.\d{1,2})?$/;

function isRealDate(value: string) {
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** ค่าว่าง / null จาก FormData → undefined */
export const emptyToUndefined = (v: unknown) =>
  v === null || (typeof v === "string" && v.trim() === "") ? undefined : v;

// ---- ฟิลด์ที่ใช้ร่วมกัน (รายการ / รายการประจำ) ----

export const typeSchema = z.enum(TRANSACTION_TYPES, { error: "กรุณาเลือกประเภท" });

/** หมวดหมู่ (ไม่บังคับ): ว่าง → null */
export const optionalCategoryIdSchema = z.preprocess(
  emptyToUndefined,
  z.uuid({ error: "หมวดหมู่ไม่ถูกต้อง" }).nullish().transform((v) => v ?? null),
);

/** วันที่ "YYYY-MM-DD" ที่มีอยู่จริง (เช่น 2027-02-29 ไม่ผ่าน) */
export const dateStringSchema = (requiredMessage = "กรุณาเลือกวันที่") =>
  z.preprocess(
    emptyToUndefined,
    z
      .string({ error: requiredMessage })
      .regex(ISO_DATE, { error: "รูปแบบวันที่ไม่ถูกต้อง" })
      .refine(isRealDate, { error: "วันที่ไม่ถูกต้อง" }),
  );

/** บันทึกช่วยจำ (ไม่บังคับ): ตัดช่องว่าง, ว่าง → null, ยาวไม่เกิน 500 */
export const optionalNoteSchema = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .max(MAX_NOTE_LENGTH, { error: `บันทึกช่วยจำยาวได้ไม่เกิน ${MAX_NOTE_LENGTH} ตัวอักษร` })
    .nullish()
    .transform((v) => v ?? null),
);

/**
 * จำนวนเงินจากฟอร์ม (string) → number: > 0, ทศนิยมไม่เกิน 2, ไม่เกิน numeric(12,2)
 * ใช้ร่วมกันทั้งรายการ (transactions) และงบประมาณ (budgets)
 */
export const amountSchema = z.preprocess(
  emptyToUndefined,
  z
    .string({ error: "กรุณากรอกจำนวนเงิน" })
    .trim()
    .transform((s) => s.replace(/,/g, "")) // รับ "1,234.50" ได้
    .refine((s) => AMOUNT.test(s), {
      error: "จำนวนเงินต้องเป็นตัวเลข และมีทศนิยมไม่เกิน 2 ตำแหน่ง",
    })
    .transform(Number)
    .refine((n) => n > 0, { error: "จำนวนเงินต้องมากกว่า 0" })
    .refine((n) => n <= MAX_AMOUNT, { error: "จำนวนเงินมากเกินไป" }),
);

/**
 * schema ข้อมูลรายการจากฟอร์ม (รับเป็น string จาก FormData)
 * ใช้ตรวจฝั่ง server ใน Server Actions
 */
export const transactionInputSchema = z.object({
  type: typeSchema,
  amount: amountSchema,
  categoryId: optionalCategoryIdSchema,
  occurredOn: dateStringSchema(),
  note: optionalNoteSchema,
});

export type TransactionInput = z.infer<typeof transactionInputSchema>;
export type TransactionField = keyof TransactionInput;

export const transactionIdSchema = z.uuid({ error: "ไม่พบรายการ" });

/** อ่านค่าจาก FormData เป็น object ดิบ (ยังไม่ validate) */
export function formDataToTransactionInput(formData: FormData) {
  return {
    type: formData.get("type"),
    amount: formData.get("amount"),
    categoryId: formData.get("categoryId"),
    occurredOn: formData.get("occurredOn"),
    note: formData.get("note"),
  };
}

/** แปลง error ของ zod เป็น { field: ข้อความแรก } สำหรับแสดงใต้ช่องกรอก */
export function fieldErrorsOf<F extends string = TransactionField>(
  error: z.ZodError,
): Partial<Record<F, string>> {
  const out: Partial<Record<F, string>> = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as F | undefined;
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}
