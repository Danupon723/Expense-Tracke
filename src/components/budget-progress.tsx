import type { ReactNode } from "react";

import { Amount } from "@/components/amount";
import { CategoryTile } from "@/components/category-tile";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { formatBudgetPercent, type BudgetStatus, type BudgetUsage } from "@/lib/budget";
import { formatTHB } from "@/lib/format";

// สถานะไม่ได้บอกด้วยสีอย่างเดียว: มีไอคอน (ใน Badge) + ข้อความกำกับเสมอ
const STATUS: Record<BudgetStatus, { bar: string; tone: BadgeTone; label: string }> = {
  ok: { bar: "bg-success-600", tone: "success", label: "อยู่ในงบ" },
  warning: { bar: "bg-warning-700", tone: "warning", label: "ใกล้เต็มงบ" },
  over: { bar: "bg-danger-600", tone: "danger", label: "เกินงบ" },
};

/** ข้อความอ่านออกเสียง (aria-valuetext) — เป็นข้อความล้วน ไม่ผ่านโหมดซ่อนยอด */
function statusText(u: BudgetUsage): string {
  if (u.status === "over") return `เกินงบ ${formatTHB(-u.remaining)}`;
  if (u.status === "warning") {
    return u.remaining === 0 ? "ใช้ครบงบแล้ว" : `ใช้ไปแล้ว ${formatBudgetPercent(u.percent)} เหลือ ${formatTHB(u.remaining)}`;
  }
  return `เหลือ ${formatTHB(u.remaining)}`;
}

function statusMessage(u: BudgetUsage): ReactNode {
  if (u.status === "over") return <>เกินงบ <Amount value={-u.remaining} /></>;
  if (u.status === "warning") {
    return u.remaining === 0 ? "ใช้ครบงบแล้ว" : <>เหลือ <Amount value={u.remaining} /></>;
  }
  return <>เหลือ <Amount value={u.remaining} /></>;
}

/** แถบความคืบหน้าการใช้งบ + "ใช้ไป X จาก Y" + ป้ายสถานะ (ไอคอน+ข้อความ) */
export function BudgetProgress({
  name,
  usage,
  tileSlot,
  tileIcon,
}: {
  name: string;
  usage: BudgetUsage;
  /** ช่องสีของหมวด (ถ้าส่งมา จะแสดงไอคอนหมวดนำหน้า) */
  tileSlot?: number | null;
  /** รหัสไอคอนของหมวด (ไม่ส่ง = เดาจากชื่อ) */
  tileIcon?: string | null;
}) {
  const s = STATUS[usage.status];
  const percentText = formatBudgetPercent(usage.percent);

  return (
    <div>
      <div className="flex items-center gap-3">
        {tileSlot !== undefined && <CategoryTile name={name} type="expense" slot={tileSlot} icon={tileIcon} />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="font-medium text-ink">{name}</span>
            <Badge tone={s.tone}>{s.label}</Badge>
          </div>
          <p className="text-sm text-ink-soft">
            ใช้ไป <Amount value={usage.spent} className="font-medium text-ink" /> จาก <Amount value={usage.budget} />
          </p>
        </div>
      </div>

      <div
        role="progressbar"
        aria-label={`งบ${name}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(usage.barPercent)}
        aria-valuetext={`ใช้ไป ${percentText} — ${s.label}: ${statusText(usage)}`}
        className="mt-3 h-2.5 overflow-hidden rounded-full bg-sunken"
      >
        <div
          className={`h-full origin-left animate-grow-x rounded-full ${s.bar}`}
          style={{ width: `${usage.barPercent}%` }}
        />
      </div>

      <p className="mt-1.5 flex items-center justify-between gap-2 text-sm text-ink-soft">
        <span>{statusMessage(usage)}</span>
        <span className="money">{percentText}</span>
      </p>
    </div>
  );
}
