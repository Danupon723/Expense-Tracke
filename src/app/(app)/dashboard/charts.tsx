"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useSyncExternalStore } from "react";

import { Amount } from "@/components/amount";
import { getResolvedSnapshot, getServerResolved, subscribe } from "@/components/theme-store";
import { CHART_CHROME, categoryColor, seriesColors } from "@/lib/chart-colors";
import type { CategorySlice, MonthBar } from "@/lib/dashboard";
import { formatTHB } from "@/lib/format";

// เล่นแอนิเมชันกราฟตอนเข้าหน้า ยกเว้นผู้ใช้ตั้ง "ลดการเคลื่อนไหว" ในระบบ
const REDUCED = "(prefers-reduced-motion: reduce)";
function useAnimateCharts() {
  const reduced = useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(REDUCED);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
  return !reduced;
}

// ข้อความใช้สีตัวอักษร (zinc) เสมอ — สีของ series ใช้กับ "เครื่องหมาย" เท่านั้น
// สีขึ้นกับธีม (สว่าง/มืด) — Recharts ต้องการค่าสีจริงใน attribute จึงอ่านธีมจาก store
function useChartTheme() {
  const theme = useSyncExternalStore(subscribe, getResolvedSnapshot, getServerResolved);
  return { theme, chrome: CHART_CHROME[theme], series: seriesColors(theme) };
}

const compact = new Intl.NumberFormat("th-TH", { notation: "compact", maximumFractionDigits: 1 });
const formatPercent = (p: number) =>
  `${p.toLocaleString("th-TH", { maximumFractionDigits: 1, minimumFractionDigits: p > 0 && p < 1 ? 1 : 0 })}%`;

function TooltipBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-sm shadow-pop">{children}</div>
  );
}

function Swatch({ color }: { color: string }) {
  return <span aria-hidden className="inline-block size-3 shrink-0 rounded-sm" style={{ backgroundColor: color }} />;
}

// ------------------------------------------------------------------ Donut

export function ExpenseDonut({ slices, total }: { slices: CategorySlice[]; total: number }) {
  const { theme, chrome } = useChartTheme();
  const animate = useAnimateCharts();
  return (
    <div className="grid items-center gap-6 sm:grid-cols-[200px_1fr] lg:grid-cols-1 xl:grid-cols-[200px_1fr]">
      <div
        className="relative mx-auto h-[200px] w-[200px]"
        role="img"
        aria-label={`สัดส่วนรายจ่ายแยกตามหมวดหมู่ รวม ${formatTHB(total)} รายละเอียดอยู่ในตารางข้างๆ`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="amount"
              nameKey="name"
              innerRadius="62%"
              outerRadius="100%"
              startAngle={90}
              endAngle={-270}
              stroke={chrome.surface}
              strokeWidth={2}
              isAnimationActive={animate}
              animationDuration={800}
              animationEasing="ease-out"
            >
              {slices.map((s) => (
                <Cell key={s.key} fill={categoryColor(s.colorSlot, theme)} />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                const s = active ? (payload?.[0]?.payload as CategorySlice | undefined) : undefined;
                if (!s) return null;
                return (
                  <TooltipBox>
                    <div className="flex items-center gap-2 font-medium text-zinc-900">
                      <Swatch color={categoryColor(s.colorSlot, theme)} />
                      {s.name}
                    </div>
                    <div className="mt-0.5 text-zinc-600">
                      <Amount value={s.amount} /> · {formatPercent(s.percent)}
                    </div>
                  </TooltipBox>
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        {/* ยอดรวมกลางวง */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-ink-soft">รายจ่ายรวม</span>
          <Amount value={total} className="text-base font-semibold text-zinc-900" />
        </div>
      </div>

      {/* ตาราง = legend + ตัวเลขจริง (จำเป็น เพราะบางสี contrast ต่ำ และไม่ให้สีเป็นตัวบอกอย่างเดียว) */}
      <table className="w-full text-sm">
        <caption className="sr-only">รายจ่ายแยกตามหมวดหมู่</caption>
        <thead className="text-left text-xs text-zinc-500">
          <tr>
            <th scope="col" className="pb-2 font-medium">หมวดหมู่</th>
            <th scope="col" className="pb-2 text-right font-medium">จำนวนเงิน</th>
            <th scope="col" className="pb-2 text-right font-medium">สัดส่วน</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {slices.map((s) => (
            <tr key={s.key}>
              <td className="py-2">
                <span className="flex items-center gap-2 text-zinc-900">
                  <Swatch color={categoryColor(s.colorSlot, theme)} />
                  {s.name}
                </span>
              </td>
              <td className="py-2 text-right text-zinc-900"><Amount value={s.amount} /></td>
              <td className="py-2 text-right tabular-nums text-zinc-600">{formatPercent(s.percent)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ------------------------------------------------------------------ Bars

export function IncomeExpenseBars({ data }: { data: MonthBar[] }) {
  const { chrome, series } = useChartTheme();
  const animate = useAnimateCharts();
  const SERIES = [
    { key: "income", name: "รายรับ", color: series.income },
    { key: "expense", name: "รายจ่าย", color: series.expense },
  ] as const;
  const AXIS_TEXT = chrome.axisText;
  const GRID = chrome.grid;

  return (
    <div>
      <div role="img" aria-label="กราฟแท่งเปรียบเทียบรายรับและรายจ่าย 6 เดือนล่าสุด ดูตัวเลขได้ในตารางด้านล่าง">
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={data} barGap={2} barCategoryGap="22%" margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={{ stroke: GRID }}
              tick={{ fill: AXIS_TEXT, fontSize: 12 }}
              interval={0}
            />
            <YAxis
              tickFormatter={(v: number) => `฿${compact.format(v)}`}
              tickLine={false}
              axisLine={false}
              tick={{ fill: AXIS_TEXT, fontSize: 12 }}
              width={56}
            />
            <Tooltip
              cursor={{ fill: chrome.cursor }}
              content={({ active, payload }) => {
                const row = active ? (payload?.[0]?.payload as MonthBar | undefined) : undefined;
                if (!row) return null;
                const net = row.income - row.expense;
                return (
                  <TooltipBox>
                    <div className="mb-1 font-medium text-zinc-900">{row.label}</div>
                    {SERIES.map((s) => (
                      <div key={s.key} className="flex items-center justify-between gap-4 text-zinc-600">
                        <span className="flex items-center gap-2">
                          <Swatch color={s.color} />
                          {s.name}
                        </span>
                        <Amount value={row[s.key]} className="text-zinc-900" />
                      </div>
                    ))}
                    <div className="mt-1 flex justify-between gap-4 border-t border-line pt-1 text-zinc-600">
                      <span>คงเหลือ</span>
                      <Amount value={net} className="font-medium text-zinc-900" />
                    </div>
                  </TooltipBox>
                );
              }}
            />
            <Legend
              verticalAlign="top"
              align="right"
              height={32}
              iconType="square"
              iconSize={12}
              formatter={(value: string) => <span style={{ color: AXIS_TEXT }}>{value}</span>}
            />
            {SERIES.map((s) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.name}
                fill={s.color}
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
                isAnimationActive={animate}
                animationDuration={700}
                animationEasing="ease-out"
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-zinc-600 hover:text-zinc-900">ดูข้อมูลเป็นตาราง</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[420px]">
            <thead className="text-left text-xs text-zinc-500">
              <tr>
                <th scope="col" className="py-2 font-medium">เดือน</th>
                <th scope="col" className="py-2 text-right font-medium">รายรับ</th>
                <th scope="col" className="py-2 text-right font-medium">รายจ่าย</th>
                <th scope="col" className="py-2 text-right font-medium">คงเหลือ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.map((row) => (
                <tr key={row.month}>
                  <th scope="row" className="py-2 text-left font-normal text-zinc-900">{row.label}</th>
                  <td className="py-2 text-right text-zinc-900"><Amount value={row.income} /></td>
                  <td className="py-2 text-right text-zinc-900"><Amount value={row.expense} /></td>
                  <td className="py-2 text-right text-zinc-900"><Amount value={row.income - row.expense} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
