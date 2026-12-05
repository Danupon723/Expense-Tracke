"use client";

import Link from "next/link";
import { Fragment, useState, useSyncExternalStore } from "react";

import { Amount } from "@/components/amount";
import { CategoryTile } from "@/components/category-tile";
import { Modal } from "@/components/modal";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { RepeatIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { formatThaiDate, formatTHB } from "@/lib/format";
import { groupByDay } from "@/lib/group-days";
import { staggerStyle } from "@/lib/stagger";
import { subtractRows, type FilteredTotals } from "@/lib/tx-filters";
import type { Category, Transaction } from "@/types/database";

import { deleteTransaction } from "./actions";
import { pendingDeletes, UNDO_MS } from "./pending-deletes";
import { TransactionForm } from "./transaction-form";

type Props = {
  transactions: Transaction[];
  categories: Category[];
  /** categoryId → ช่องสี 0–7 (หมวดรายจ่าย) */
  slots: Record<string, number>;
  today: string;
  /** ยอดรวมของ "ผลที่กรอง" ทั้งหมด (ไม่ใช่แค่ที่แสดง) — null = ไม่ได้กรอง ไม่แสดงสรุป */
  totals: FilteredTotals | null;
  /** true = ไม่จัดกลุ่มตามวัน (เรียงตามจำนวนเงิน — ลำดับในหน้าไม่ใช่ลำดับวัน) แสดงวันที่ในแต่ละแถวแทน */
  flat?: boolean;
};

const NO_PENDING: ReadonlySet<string> = new Set();
/** ระยะเวลาแอนิเมชันหุบออก (ต้องตรงกับ duration ใน class ด้านล่าง) */
const LEAVE_MS = 240;

export function TransactionList({ transactions: all, categories, slots, today, totals, flat = false }: Props) {
  const [editing, setEditing] = useState<Transaction | null>(null);
  const toast = useToast();
  // รายการที่เพิ่งลบและยังเลิกทำได้ — ซ่อนไว้ก่อน
  const pending = useSyncExternalStore(pendingDeletes.subscribe, pendingDeletes.snapshot, () => NO_PENDING);
  // รายการที่เพิ่งลบจะ "หุบออก" ~240ms ก่อนถอดออกจากหน้าจอ (ระหว่างนั้นยังเรนเดอร์อยู่แต่ไม่รับการกด)
  const [leaving, setLeaving] = useState<ReadonlySet<string>>(NO_PENDING);
  const transactions = all.filter((t) => !pending.has(t.id) || leaving.has(t.id));
  const isLeaving = (t: Transaction) => pending.has(t.id);

  const catById = new Map(categories.map((c) => [c.id, c]));
  const nameOf = (t: Transaction) => (t.category_id && catById.get(t.category_id)?.name) || "ไม่ระบุหมวดหมู่";
  const iconOf = (t: Transaction) => (t.category_id ? (catById.get(t.category_id)?.icon ?? null) : null);
  const slotOf = (t: Transaction) => (t.category_id ? (slots[t.category_id] ?? null) : null);

  /** ลบแบบเลิกทำได้: ซ่อนรายการทันที แล้วรอ UNDO_MS ก่อนลบจริง (ไม่ต้องยืนยัน) */
  function removeWithUndo(t: Transaction) {
    const label = nameOf(t);
    setLeaving((s) => new Set(s).add(t.id));
    window.setTimeout(
      () =>
        setLeaving((s) => {
          const n = new Set(s);
          n.delete(t.id);
          return n;
        }),
      LEAVE_MS,
    );
    pendingDeletes.schedule(
      t.id,
      async () => {
        const res = await deleteTransaction(t.id);
        if (!res.ok) {
          // ลบไม่สำเร็จ → รายการกลับมาแสดง (ออกจากคิวรอแล้ว) พร้อมบอกเหตุผล
          toast.show({ tone: "danger", title: "ลบไม่สำเร็จ", description: res.error ?? "ลองอีกครั้ง หากยังไม่ได้ให้รีเฟรชหน้านี้" });
        }
      },
      UNDO_MS,
    );
    toast.show({
      tone: "success",
      title: "ลบแล้ว",
      description: label,
      duration: UNDO_MS,
      action: {
        label: "เลิกทำ",
        onClick: () => {
          if (!pendingDeletes.undo(t.id)) toast.show({ tone: "warning", title: "เลิกทำไม่ได้แล้ว", description: "รายการถูกลบไปแล้ว" });
        },
      },
    });
  }

  const summary = totals ? <FilterSummary totals={subtractRows(totals, all.filter((t) => pending.has(t.id)))} /> : null;

  if (transactions.length === 0 && totals) {
    return (
      <>
        {summary}
        <EmptyState
          title="ไม่พบรายการที่ตรงกับตัวกรอง"
          description="ลองเปลี่ยนคำค้น ขยายช่วงวันที่ หรือล้างตัวกรองเพื่อดูรายการทั้งหมด"
          action={
            <Link href="/transactions" className={buttonClass({ variant: "secondary" })}>
              ล้างตัวกรอง
            </Link>
          }
        />
      </>
    );
  }

  if (transactions.length === 0) {
    return (
      <EmptyState
        title="ยังไม่มีรายการ"
        description="เริ่มจากบันทึกรายจ่ายหรือรายรับแรกของคุณ — แค่กรอกจำนวนเงินกับหมวดหมู่ก็พอ"
        action={
          <Link href="/recurring" className={buttonClass({ variant: "secondary" })}>
            <RepeatIcon className="size-4" /> หรือตั้งรายการประจำ
          </Link>
        }
      />
    );
  }

  const groups = flat
    ? [{ date: "flat", label: "เรียงตามจำนวนเงิน", income: 0, expense: 0, net: 0, items: transactions }]
    : groupByDay(transactions, today);
  // ลำดับรวมของรายการ (ข้ามกลุ่มวัน) ไว้ทยอยแสดง
  const order = new Map(transactions.map((t, i) => [t.id, i]));

  // ข้อความที่ screen reader อ่าน ให้รู้ว่าปุ่มเป็นของรายการไหน
  const describe = (t: Transaction) => `${nameOf(t)} ${formatTHB(t.amount)} วันที่ ${formatThaiDate(t.occurred_on)}`;

  const actions = (t: Transaction) => (
    <div className="flex justify-end gap-1">
      <button
        type="button"
        onClick={() => setEditing(t)}
        aria-label={`แก้ไข ${describe(t)}`}
        className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-medium text-ink-soft transition-colors hover:bg-sunken hover:text-ink"
      >
        แก้ไข
      </button>
      <button
        type="button"
        onClick={() => removeWithUndo(t)}
        aria-label={`ลบ ${describe(t)}`}
        className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-medium text-danger-700 transition-colors hover:bg-danger-50"
      >
        ลบ
      </button>
    </div>
  );

  return (
    <>
      {summary}
      {/* มือถือ: การ์ดจัดกลุ่มตามวัน */}
      <div className="space-y-5 md:hidden">
        {groups.map((g) => (
          <section key={g.date} aria-label={g.label}>
            <DayHeading label={g.label} income={g.income} expense={g.expense} />
            <ul className="mt-2 space-y-2">
              {g.items.map((t) => (
                <li
                  key={t.id}
                  style={staggerStyle(order.get(t.id) ?? 0)}
                  aria-hidden={isLeaving(t) || undefined}
                  className={cn(
                    "stagger grid transition-[grid-template-rows,opacity,transform] duration-[240ms] ease-in motion-reduce:transition-none",
                    isLeaving(t) ? "pointer-events-none grid-rows-[0fr] translate-x-6 opacity-0" : "grid-rows-[1fr]",
                  )}
                >
                  <div className="min-h-0 overflow-hidden">
                  <div className="rounded-xl border border-line bg-surface p-3 shadow-card">
                  <div className="flex items-center gap-3">
                    <CategoryTile name={nameOf(t)} type={t.type} slot={slotOf(t)} icon={iconOf(t)} recurring={Boolean(t.recurring_id)} />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-2 font-medium text-ink">
                        {nameOf(t)}
                        {t.recurring_id && <RecurringBadge />}
                      </p>
                      {flat && <p className="text-sm text-ink-soft">{formatThaiDate(t.occurred_on)}</p>}
                      {t.note && <p className="truncate text-sm text-ink-soft">{t.note}</p>}
                    </div>
                    <AmountText t={t} />
                  </div>
                  <div className="mt-2 border-t border-line pt-1">{actions(t)}</div>
                  </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {/* จอใหญ่: ตารางจัดกลุ่มตามวัน (เลื่อนแนวนอนได้ถ้าแคบ) */}
      <div className="hidden overflow-x-auto rounded-2xl border border-line bg-surface shadow-card md:block">
        <table className="w-full min-w-[640px] text-sm">
          <caption className="sr-only">รายการรับจ่าย จัดกลุ่มตามวัน</caption>
          <thead className="border-b border-line text-left text-ink-soft">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">หมวดหมู่</th>
              <th scope="col" className="px-4 py-3 font-medium">บันทึกช่วยจำ</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">จำนวนเงิน</th>
              <th scope="col" className="px-4 py-3"><span className="sr-only">จัดการ</span></th>
            </tr>
          </thead>
          {groups.map((g) => (
            <tbody key={g.date} className="border-b border-line last:border-0">
              <tr className="bg-sunken">
                <th scope="colgroup" colSpan={4} className="px-4 py-2 text-left font-normal">
                  <DayHeading label={g.label} income={g.income} expense={g.expense} inline />
                </th>
              </tr>
              {g.items.map((t) => (
                <Fragment key={t.id}>
                  <tr
                    style={staggerStyle(order.get(t.id) ?? 0)}
                    aria-hidden={isLeaving(t) || undefined}
                    className={cn(
                      "stagger border-t border-line transition-[opacity,transform] duration-[240ms] first:border-0 hover:bg-sunken/60 motion-reduce:transition-none",
                      isLeaving(t) && "pointer-events-none translate-x-6 opacity-0",
                    )}
                  >
                    <td className="whitespace-nowrap px-4 py-2.5">
                      <span className="flex items-center gap-3 font-medium text-ink">
                        <CategoryTile name={nameOf(t)} type={t.type} slot={slotOf(t)} icon={iconOf(t)} />
                        {nameOf(t)}
                        {t.recurring_id && <RecurringBadge />}
                        {flat && <span className="font-normal text-ink-soft">{formatThaiDate(t.occurred_on)}</span>}
                      </span>
                    </td>
                    <td className="max-w-xs truncate px-4 py-2.5 text-ink-soft" title={t.note ?? undefined}>
                      {t.note || (
                        <>
                          <span aria-hidden>—</span>
                          <span className="sr-only">ไม่มี</span>
                        </>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right">
                      <AmountText t={t} />
                    </td>
                    <td className="whitespace-nowrap px-2 py-1.5">{actions(t)}</td>
                  </tr>
                </Fragment>
              ))}
            </tbody>
          ))}
        </table>
      </div>

      <Modal open={editing !== null} title="แก้ไขรายการ" onClose={() => setEditing(null)}>
        {editing && (
          <TransactionForm
            key={editing.id}
            transaction={editing}
            categories={categories}
            today={today}
            onSaved={() => {
              setEditing(null);
              toast.show({ tone: "success", title: "บันทึกการแก้ไขแล้ว" });
            }}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

    </>
  );
}

/** หัววัน: ชื่อวัน + ยอดรวมรับ/จ่ายของวันนั้น (ข้อความ + เครื่องหมาย ไม่พึ่งสีอย่างเดียว) */
function DayHeading({ label, income, expense, inline = false }: { label: string; income: number; expense: number; inline?: boolean }) {
  return (
    <div className={cn("flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5", !inline && "px-1")}>
      <h3 className="font-semibold text-ink">{label}</h3>
      <p className="flex flex-wrap gap-x-3 text-sm text-ink-soft">
        {income > 0 && (
          <span>
            รับ <Amount value={income} type="income" className="font-medium text-income-700" />
          </span>
        )}
        {expense > 0 && (
          <span>
            จ่าย <Amount value={expense} type="expense" className="font-medium text-expense-600" />
          </span>
        )}
      </p>
    </div>
  );
}

/** ป้าย "ประจำ" — รายการที่ระบบสร้างจากรายการประจำ (มีข้อความ ไม่ใช่สีอย่างเดียว) */
function RecurringBadge() {
  return (
    <Badge tone="info" className="py-0">
      <RepeatIcon className="size-3" />
      ประจำ
      <span className="sr-only"> (สร้างอัตโนมัติจากรายการประจำ)</span>
    </Badge>
  );
}

function AmountText({ t }: { t: Transaction }) {
  return (
    <span className={cn("font-semibold", t.type === "income" ? "text-income-700" : "text-expense-600")}>
      <span className="sr-only">{t.type === "income" ? "รายรับ " : "รายจ่าย "}</span>
      <Amount value={t.amount} type={t.type} />
    </span>
  );
}

/** สรุปผลที่กรอง: จำนวนรายการ + รวมรับ/จ่าย/สุทธิ (ข้อความ+เครื่องหมาย ไม่พึ่งสีอย่างเดียว) */
function FilterSummary({ totals }: { totals: FilteredTotals }) {
  const net = Math.round((totals.income - totals.expense) * 100) / 100;
  return (
    <section aria-label="สรุปผลที่กรอง" className="mb-4 rounded-2xl border border-line bg-surface p-4 shadow-card">
      <p role="status" aria-live="polite" className="text-sm text-ink-soft">
        พบ <span className="money font-semibold text-ink">{totals.count.toLocaleString("th-TH")}</span> รายการ
      </p>
      <dl className="mt-2 grid grid-cols-3 gap-3 text-sm">
        <div>
          <dt className="text-ink-soft">รายรับรวม</dt>
          <dd className="font-semibold text-income-700">
            <Amount value={totals.income} type="income" />
          </dd>
        </div>
        <div>
          <dt className="text-ink-soft">รายจ่ายรวม</dt>
          <dd className="font-semibold text-expense-600">
            <Amount value={totals.expense} type="expense" />
          </dd>
        </div>
        <div>
          <dt className="text-ink-soft">สุทธิ</dt>
          <dd className="font-semibold text-ink">
            <Amount value={Math.abs(net)} />
            {net !== 0 && <span className="ml-1 text-xs font-normal text-ink-soft">{net > 0 ? "(รับมากกว่า)" : "(จ่ายมากกว่า)"}</span>}
          </dd>
        </div>
      </dl>
    </section>
  );
}
