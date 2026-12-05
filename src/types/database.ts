import type { TransactionType } from "@/lib/validation/transaction";

export type Category = {
  id: string;
  name: string;
  type: TransactionType;
  /** รหัสสี c0–c7 (null = อัตโนมัติ) */
  color?: string | null;
  /** รหัสไอคอน (null = เดาจากชื่อ) */
  icon?: string | null;
};

export type Transaction = {
  id: string;
  type: TransactionType;
  amount: number;
  category_id: string | null;
  note: string | null;
  occurred_on: string; // YYYY-MM-DD
  created_at: string;
  /** ไม่ null = สร้างจากรายการประจำ */
  recurring_id: string | null;
};

export type Recurring = {
  id: string;
  type: TransactionType;
  amount: number;
  category_id: string | null;
  note: string | null;
  day_of_month: number;
  start_date: string; // YYYY-MM-DD
  end_date: string | null;
  is_active: boolean;
  last_generated_on: string | null;
};
