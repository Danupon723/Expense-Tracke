import type { TransactionType } from "@/lib/validation/transaction";

export type Category = {
  id: string;
  name: string;
  type: TransactionType;
};

export type Transaction = {
  id: string;
  type: TransactionType;
  amount: number;
  category_id: string | null;
  note: string | null;
  occurred_on: string; // YYYY-MM-DD
  created_at: string;
};
