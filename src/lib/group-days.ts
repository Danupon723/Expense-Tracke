// จัดกลุ่มรายการตามวัน + ยอดรวมต่อวัน — pure function (ทดสอบได้) รวมเงินเป็นสตางค์

import { formatThaiDate } from "./format";

export type DayTx = { type: "income" | "expense"; amount: number | string; occurred_on: string };

export type DayGroup<T extends DayTx> = {
  /** YYYY-MM-DD */
  date: string;
  /** "วันนี้" / "เมื่อวาน" / "วันศุกร์ 5 ธ.ค. 2569" */
  label: string;
  income: number;
  expense: number;
  /** รายรับ − รายจ่าย ของวันนั้น */
  net: number;
  items: T[];
};

const WEEKDAY = new Intl.DateTimeFormat("th-TH", { weekday: "long", timeZone: "UTC" });

export function addDays(isoDate: string, delta: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

export function dayLabel(date: string, today: string): string {
  if (date === today) return "วันนี้";
  if (date === addDays(today, -1)) return "เมื่อวาน";
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return date;
  return `${WEEKDAY.format(d)} ${formatThaiDate(date)}`;
}

const toSatang = (n: number | string) => Math.round(Number(n) * 100);

/** รักษาลำดับของรายการที่ส่งมา (ควรเรียงวันใหม่→เก่าแล้ว) — วันเดียวกันที่ติดกันรวมเป็นกลุ่มเดียว */
export function groupByDay<T extends DayTx>(transactions: T[], today: string): DayGroup<T>[] {
  const groups: (DayGroup<T> & { _i: number; _e: number })[] = [];
  const byDate = new Map<string, DayGroup<T> & { _i: number; _e: number }>();
  for (const tx of transactions) {
    let g = byDate.get(tx.occurred_on);
    if (!g) {
      g = { date: tx.occurred_on, label: dayLabel(tx.occurred_on, today), income: 0, expense: 0, net: 0, items: [], _i: 0, _e: 0 };
      byDate.set(tx.occurred_on, g);
      groups.push(g);
    }
    g.items.push(tx);
    if (tx.type === "income") g._i += toSatang(tx.amount);
    else g._e += toSatang(tx.amount);
  }
  return groups.map(({ _i, _e, ...g }) => ({ ...g, income: _i / 100, expense: _e / 100, net: (_i - _e) / 100 }));
}
