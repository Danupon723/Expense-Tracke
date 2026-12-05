import type { ReactNode } from "react";

import { Amount } from "@/components/amount";
import { Card, CardHeader } from "@/components/ui/card";
import { ArrowDownIcon, ArrowUpIcon, MinusIcon, TagIcon, WalletIcon, CalendarIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { staggerStyle } from "@/lib/stagger";
import { expenseChangeText, savingsRateText, type Insights } from "@/lib/insights";

/**
 * ข้อมูลเชิงลึกของเดือนที่เลือก — ตัวเลขคำนวณฝั่ง server (lib/insights) ที่นี่แค่แสดงผล
 * จำนวนเงินแสดงผ่าน <Amount> เพื่อให้ปุ่มซ่อนยอดใช้ได้ · ทุกข้อมีข้อความ+ไอคอน ไม่พึ่งสีอย่างเดียว
 */
export function InsightsCard({ insights, monthLabel }: { insights: Insights; monthLabel: string }) {
  const { topCategory, dailyAverage, savingsRate, expenseChange } = insights;
  const savings = savingsRate ? savingsRateText(savingsRate.percent) : null;

  const items: { key: string; icon: ReactNode; title: string; body: ReactNode; hint?: ReactNode }[] = [];

  if (topCategory) {
    items.push({
      key: "top",
      icon: <TagIcon className="size-5" />,
      title: "หมวดที่ใช้จ่ายสูงสุด",
      body: (
        <>
          <strong className="text-ink">{topCategory.name}</strong> <Amount value={topCategory.amount} className="font-semibold text-ink" />
        </>
      ),
      hint: `คิดเป็น ${topCategory.sharePercent}% ของรายจ่ายทั้งหมด`,
    });
  }
  if (dailyAverage) {
    items.push({
      key: "avg",
      icon: <CalendarIcon className="size-5" />,
      title: "เฉลี่ยรายจ่ายต่อวัน",
      body: (
        <>
          <Amount value={dailyAverage.amount} className="font-semibold text-ink" /> ต่อวัน
        </>
      ),
      hint: dailyAverage.isPartialMonth ? `เฉลี่ยจาก ${dailyAverage.days} วันที่ผ่านมาของเดือน` : `เฉลี่ยทั้งเดือน (${dailyAverage.days} วัน)`,
    });
  }
  if (savingsRate && savings) {
    items.push({
      key: "save",
      icon: <WalletIcon className="size-5" />,
      title: "อัตราการออม",
      body: (
        <span className={cn("money font-semibold", savings.tone === "good" ? "text-income-700" : savings.tone === "bad" ? "text-danger-700" : "text-ink")}>
          {savingsRate.percent}%
        </span>
      ),
      hint: `${savings.text} — (รายรับ − รายจ่าย) ÷ รายรับ`,
    });
  }
  if (expenseChange) {
    const Icon = expenseChange.direction === "up" ? ArrowUpIcon : expenseChange.direction === "down" ? ArrowDownIcon : MinusIcon;
    items.push({
      key: "change",
      icon: <Icon className="size-5" />,
      title: "เทียบเดือนก่อน",
      body: <span className="font-semibold text-ink">{expenseChangeText(expenseChange)}</span>,
    });
  }

  if (items.length === 0) return null;

  return (
    <Card as="section" aria-labelledby="insights-heading" lift style={staggerStyle(3)} className="stagger mt-6">
      <CardHeader title={<span id="insights-heading">ข้อมูลเชิงลึกเดือน{monthLabel}</span>} />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((i) => (
          <li key={i.key} className="flex gap-3">
            <span aria-hidden className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-sunken text-ink-soft">
              {i.icon}
            </span>
            <div className="min-w-0">
              <p className="text-sm text-ink-soft">{i.title}</p>
              <p className="mt-0.5 text-ink">{i.body}</p>
              {i.hint && <p className="mt-0.5 text-sm text-ink-soft">{i.hint}</p>}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
