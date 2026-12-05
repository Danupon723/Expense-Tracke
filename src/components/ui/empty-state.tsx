import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

import { WalletIcon } from "./icons";

/** หน้าว่าง = คำเชิญให้ทำอะไรต่อ: บอกว่าไม่มีอะไร + ทำอะไรได้ + ปุ่มลัด */
export function EmptyState({
  title,
  description,
  action,
  icon = <WalletIcon className="size-6" />,
  className,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-2xl border border-dashed border-line-strong bg-surface px-6 py-12 text-center", className)}>
      <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">{icon}</span>
      <p className="mt-4 text-lg font-semibold text-ink">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-sm text-sm text-ink-soft">{description}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
