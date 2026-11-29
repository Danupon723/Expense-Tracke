import { z } from "zod";

import {
  amountSchema,
  dateStringSchema,
  emptyToUndefined,
  optionalCategoryIdSchema,
  optionalNoteSchema,
  typeSchema,
} from "./transaction";

const DAY_MESSAGE = "วันที่ของเดือนต้องอยู่ระหว่าง 1–31";

/** schema รายการประจำจากฟอร์ม (string จาก FormData) — ตรวจฝั่ง server ใน Server Actions */
export const recurringInputSchema = z
  .object({
    type: typeSchema,
    amount: amountSchema,
    categoryId: optionalCategoryIdSchema,
    note: optionalNoteSchema,
    dayOfMonth: z.preprocess(
      emptyToUndefined,
      z
        .string({ error: "กรุณาเลือกวันที่ของเดือน" })
        .trim()
        .regex(/^\d{1,2}$/, { error: DAY_MESSAGE })
        .transform(Number)
        .refine((n) => n >= 1 && n <= 31, { error: DAY_MESSAGE }),
    ),
    startDate: dateStringSchema("กรุณาเลือกวันเริ่ม"),
    endDate: z.preprocess(
      emptyToUndefined,
      dateStringSchema().optional().transform((v) => v ?? null),
    ),
  })
  .refine((v) => v.endDate === null || v.endDate >= v.startDate, {
    error: "วันสิ้นสุดต้องไม่ก่อนวันเริ่ม",
    path: ["endDate"],
  });

export type RecurringInput = z.infer<typeof recurringInputSchema>;
export type RecurringField = keyof RecurringInput;

export const recurringIdSchema = z.uuid({ error: "ไม่พบรายการประจำ" });

export function formDataToRecurringInput(formData: FormData) {
  return {
    type: formData.get("type"),
    amount: formData.get("amount"),
    categoryId: formData.get("categoryId"),
    note: formData.get("note"),
    dayOfMonth: formData.get("dayOfMonth"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
  };
}
