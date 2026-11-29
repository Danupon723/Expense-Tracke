import { formatBudgetPercent, type BudgetStatus, type BudgetUsage } from "@/lib/budget";
import { formatTHB } from "@/lib/format";

// สถานะไม่ได้บอกด้วยสีอย่างเดียว: มีไอคอน + ข้อความกำกับเสมอ
const STATUS: Record<BudgetStatus, { bar: string; text: string; icon: string; label: string }> = {
  ok: { bar: "bg-emerald-600", text: "text-zinc-600", icon: "✓", label: "อยู่ในงบ" },
  warning: { bar: "bg-amber-500", text: "text-amber-800", icon: "⚠", label: "ใกล้เต็มงบ" },
  over: { bar: "bg-red-600", text: "text-red-700", icon: "⛔", label: "เกินงบ" },
};

function statusMessage(u: BudgetUsage): string {
  if (u.status === "over") return `เกินงบ ${formatTHB(-u.remaining)}`;
  if (u.status === "warning") {
    return u.remaining === 0
      ? "ใช้ครบงบแล้ว"
      : `ใช้ไปแล้ว ${formatBudgetPercent(u.percent)} เหลือ ${formatTHB(u.remaining)}`;
  }
  return `เหลือ ${formatTHB(u.remaining)}`;
}

/** แถบความคืบหน้าการใช้งบ + ข้อความ "ใช้ไป X จาก Y" และสถานะ */
export function BudgetProgress({ name, usage }: { name: string; usage: BudgetUsage }) {
  const s = STATUS[usage.status];
  const percentText = formatBudgetPercent(usage.percent);

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="font-medium text-zinc-900">{name}</span>
        <span className="text-sm tabular-nums text-zinc-600">
          ใช้ไป <span className="font-medium text-zinc-900">{formatTHB(usage.spent)}</span> จาก{" "}
          {formatTHB(usage.budget)}
        </span>
      </div>

      <div
        role="progressbar"
        aria-label={`งบ${name}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(usage.barPercent)}
        aria-valuetext={`ใช้ไป ${percentText} — ${s.label}: ${statusMessage(usage)}`}
        className="mt-2 h-2.5 overflow-hidden rounded-full bg-zinc-100"
      >
        <div className={`h-full rounded-full ${s.bar}`} style={{ width: `${usage.barPercent}%` }} />
      </div>

      <p className={`mt-1.5 flex items-center gap-1.5 text-sm ${s.text}`}>
        <span aria-hidden>{s.icon}</span>
        {usage.status !== "ok" && <span className="font-medium">{s.label}:</span>}
        <span className="tabular-nums">{statusMessage(usage)}</span>
        <span className="ml-auto tabular-nums text-zinc-500">{percentText}</span>
      </p>
    </div>
  );
}
