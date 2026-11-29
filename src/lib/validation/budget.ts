import { z } from "zod";

import { amountSchema } from "./transaction";

/** ตั้ง/แก้งบของหมวด (upsert ตาม category) — ตรวจฝั่ง server ใน Server Action */
export const budgetInputSchema = z.object({
  categoryId: z.uuid({ error: "หมวดหมู่ไม่ถูกต้อง" }),
  amount: amountSchema,
});

export type BudgetInput = z.infer<typeof budgetInputSchema>;

export const budgetIdSchema = z.uuid({ error: "ไม่พบงบประมาณ" });
