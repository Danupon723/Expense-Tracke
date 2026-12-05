import type { ReactNode } from "react";

import { Amount } from "@/components/amount";
import { Card } from "@/components/ui/card";
import { ArrowDownIcon, ArrowUpIcon, ExpenseIcon, IncomeIcon, MinusIcon, WalletIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { staggerStyle } from "@/lib/stagger";
import type { Change } from "@/lib/dashboard";

const KIND = {
  income: { icon: <IncomeIcon className="size-4" />, tile: "bg-income-50 text-income-700", value: "text-ink" },
  expense: { icon: <ExpenseIcon className="size-4" />, tile: "bg-expense-50 text-expense-600", value: "text-ink" },
  balance: { icon: <WalletIcon className="size-4" />, tile: "bg-brand-100 text-brand-800", value: "text-ink" },
} as const;

/**
 * การ์ดสรุปยอด + เปรียบเทียบเดือนก่อน
 * สีของการเปลี่ยนแปลง: "ดี" = เขียว, "ไม่ดี" = ชาด — แต่บอกด้วยลูกศร + ข้อความ "มากกว่า/น้อยกว่า" เสมอ
 * (รายจ่ายที่ลดลงถือว่าดี จึงเป็น goodWhenUp=false)
 */
export function StatCard({
  kind,
  label,
  value,
  change,
  prevLabel,
  goodWhenUp,
  note,
  index = 0,
}: {
  kind: keyof typeof KIND;
  label: string;
  value: number;
  change: Change | null;
  prevLabel: string;
  goodWhenUp: boolean;
  note?: string;
  /** ลำดับการ์ด (ไว้ทยอยแสดง) */
  index?: number;
}) {
  const k = KIND[kind];
  return (
    <Card lift style={staggerStyle(index)} className={cn("stagger", kind === "balance" && "border-brand-200 bg-brand-50")}>
      <p className="flex items-center gap-2 text-sm font-medium text-ink-soft">
        <span aria-hidden className={cn("flex size-7 items-center justify-center rounded-lg", k.tile)}>
          {k.icon}
        </span>
        {label}
      </p>
      <p className={cn("mt-3 text-3xl font-semibold tracking-tight", k.value)}>
        <Amount value={value} countUp />
      </p>
      {note && (
        <p className="mt-1 flex items-center gap-1 text-sm font-medium text-danger-700">
          <ArrowDownIcon className="size-3.5" />
          {note}
        </p>
      )}
      <ChangeLine change={change} prevLabel={prevLabel} goodWhenUp={goodWhenUp} />
    </Card>
  );
}

function ChangeLine({ change, prevLabel, goodWhenUp }: { change: Change | null; prevLabel: string; goodWhenUp: boolean }) {
  let content: ReactNode;
  let tone = "text-ink-soft";
  if (!change) {
    content = <>เดือนก่อน ({prevLabel}) ไม่มีรายการให้เทียบ</>;
  } else if (change.direction === "same") {
    content = (
      <>
        <MinusIcon className="size-3.5" /> เท่ากับเดือนก่อน
      </>
    );
  } else if (change.direction === "none") {
    content = (
      <>
        <ArrowUpIcon className="size-3.5" /> เพิ่มขึ้นจากเดือนก่อนที่เป็น ฿0
      </>
    );
    tone = goodWhenUp ? "text-income-700" : "text-expense-600";
  } else {
    const up = change.direction === "up";
    content = (
      <>
        {up ? <ArrowUpIcon className="size-3.5" /> : <ArrowDownIcon className="size-3.5" />}
        {up ? "มากกว่า" : "น้อยกว่า"}เดือนก่อน {change.percent.toLocaleString("th-TH")}%
      </>
    );
    tone = up === goodWhenUp ? "text-income-700" : "text-expense-600";
  }
  return (
    <p className={cn("mt-2 flex items-center gap-1.5 text-sm font-medium", tone)}>
      {content}
    </p>
  );
}

