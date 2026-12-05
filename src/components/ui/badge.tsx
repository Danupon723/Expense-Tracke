import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

import {
  CheckIcon,
  ErrorIcon,
  ExpenseIcon,
  IncomeIcon,
  InfoIcon,
  WarningIcon,
} from "./icons";

export type BadgeTone = "neutral" | "brand" | "income" | "expense" | "success" | "warning" | "danger" | "info";

// สีไม่ใช่ตัวสื่อเพียงอย่างเดียว: ทุกโทนที่มีความหมายมีไอคอนประจำตัว และ children ต้องเป็นข้อความ
const TONE: Record<BadgeTone, { cls: string; icon: ReactNode }> = {
  neutral: { cls: "bg-sunken text-zinc-700 ring-line", icon: null },
  brand: { cls: "bg-brand-50 text-brand-800 ring-brand-200", icon: null },
  income: { cls: "bg-income-50 text-income-800 ring-income-200", icon: <IncomeIcon className="size-3.5" /> },
  expense: { cls: "bg-expense-50 text-expense-700 ring-expense-200", icon: <ExpenseIcon className="size-3.5" /> },
  success: { cls: "bg-success-50 text-success-800 ring-success-200", icon: <CheckIcon className="size-3.5" /> },
  warning: { cls: "bg-warning-50 text-warning-900 ring-warning-200", icon: <WarningIcon className="size-3.5" /> },
  danger: { cls: "bg-danger-50 text-danger-700 ring-danger-200", icon: <ErrorIcon className="size-3.5" /> },
  info: { cls: "bg-info-50 text-info-800 ring-info-200", icon: <InfoIcon className="size-3.5" /> },
};

export function Badge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}) {
  const t = TONE[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        t.cls,
        className,
      )}
    >
      {t.icon}
      {children}
    </span>
  );
}
