"use client";

import { useState, useTransition } from "react";

import { Modal } from "@/components/modal";
import { formatThaiDate, formatTHB } from "@/lib/format";
import type { Category, Transaction } from "@/types/database";

import { deleteTransaction } from "./actions";
import { TransactionForm } from "./transaction-form";

type Props = {
  transactions: Transaction[];
  categories: Category[];
  today: string;
};

export function TransactionList({ transactions, categories, today }: Props) {
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, startDelete] = useTransition();

  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const nameOf = (t: Transaction) =>
    (t.category_id && categoryName.get(t.category_id)) || "ไม่ระบุหมวดหมู่";

  function closeDelete() {
    if (isDeleting) return;
    setDeleting(null);
    setDeleteError(null);
  }

  function confirmDelete() {
    if (!deleting) return;
    const id = deleting.id;
    startDelete(async () => {
      const res = await deleteTransaction(id);
      if (res.ok) {
        setDeleting(null);
        setDeleteError(null);
      } else {
        setDeleteError(res.error ?? "ลบไม่สำเร็จ กรุณาลองใหม่");
      }
    });
  }

  if (transactions.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
        <p className="text-lg font-medium text-zinc-700">ยังไม่มีรายการ</p>
        <p className="mt-1 text-sm text-zinc-500">เริ่มบันทึกรายรับหรือรายจ่ายแรกของคุณจากฟอร์มด้านข้าง</p>
      </div>
    );
  }

  // ข้อความที่ screen reader อ่าน ให้รู้ว่าปุ่มเป็นของรายการไหน
  const describe = (t: Transaction) =>
    `${nameOf(t)} ${formatTHB(t.amount)} วันที่ ${formatThaiDate(t.occurred_on)}`;

  const actions = (t: Transaction) => (
    <div className="flex justify-end gap-1">
      <button
        type="button"
        onClick={() => setEditing(t)}
        aria-label={`แก้ไข ${describe(t)}`}
        className="inline-flex min-h-9 items-center rounded-md px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900"
      >
        แก้ไข
      </button>
      <button
        type="button"
        onClick={() => setDeleting(t)}
        aria-label={`ลบ ${describe(t)}`}
        className="inline-flex min-h-9 items-center rounded-md px-3 text-sm font-medium text-red-700 hover:bg-red-50"
      >
        ลบ
      </button>
    </div>
  );

  return (
    <>
      {/* มือถือ: การ์ด */}
      <ul className="space-y-2 md:hidden">
        {transactions.map((t) => (
          <li key={t.id} className="rounded-xl border border-zinc-200 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-medium text-zinc-900">
                  {nameOf(t)}
                  {t.recurring_id && <RecurringBadge />}
                </p>
                <p className="text-sm text-zinc-500">{formatThaiDate(t.occurred_on)}</p>
              </div>
              <Amount t={t} />
            </div>
            {t.note && <p className="mt-2 break-words text-sm text-zinc-600">{t.note}</p>}
            <div className="mt-2 border-t border-zinc-100 pt-2">{actions(t)}</div>
          </li>
        ))}
      </ul>

      {/* จอใหญ่: ตาราง (เลื่อนแนวนอนได้ถ้าแคบ) */}
      <div className="hidden overflow-x-auto rounded-2xl border border-zinc-200 bg-white md:block">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-left text-zinc-500">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">วันที่</th>
              <th scope="col" className="px-4 py-3 font-medium">หมวดหมู่</th>
              <th scope="col" className="px-4 py-3 font-medium">บันทึกช่วยจำ</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">จำนวนเงิน</th>
              <th scope="col" className="px-4 py-3"><span className="sr-only">จัดการ</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {transactions.map((t) => (
              <tr key={t.id} className="hover:bg-zinc-50">
                <td className="whitespace-nowrap px-4 py-3 text-zinc-600">{formatThaiDate(t.occurred_on)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-zinc-900">
                  <span className="inline-flex items-center gap-2">
                    {nameOf(t)}
                    {t.recurring_id && <RecurringBadge />}
                  </span>
                </td>
                <td className="max-w-xs truncate px-4 py-3 text-zinc-600" title={t.note ?? undefined}>
                  {t.note || (<><span aria-hidden className="text-zinc-500">—</span><span className="sr-only">ไม่มี</span></>)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <Amount t={t} />
                </td>
                <td className="whitespace-nowrap px-2 py-2">{actions(t)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={editing !== null} title="แก้ไขรายการ" onClose={() => setEditing(null)}>
        {editing && (
          <TransactionForm
            key={editing.id}
            transaction={editing}
            categories={categories}
            today={today}
            onSaved={() => setEditing(null)}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      <Modal open={deleting !== null} title="ยืนยันการลบ" onClose={closeDelete}>
        {deleting && (
          <div className="space-y-4">
            <p className="text-zinc-600">
              ต้องการลบรายการ <strong className="text-zinc-900">{nameOf(deleting)}</strong>{" "}
              <Amount t={deleting} /> วันที่ {formatThaiDate(deleting.occurred_on)} ใช่หรือไม่?
              <br />
              <span className="text-sm text-zinc-500">ลบแล้วกู้คืนไม่ได้</span>
            </p>
            {deleteError && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {deleteError}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={closeDelete}
                disabled={isDeleting}
                className="flex-1 rounded-lg border border-zinc-300 px-4 py-2.5 font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={isDeleting}
                className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 font-medium text-white hover:bg-red-700 disabled:opacity-60"
              >
                {isDeleting ? "กำลังลบ..." : "ลบรายการ"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

/** ป้าย "ประจำ" — รายการที่ระบบสร้างจากรายการประจำ (มีข้อความ ไม่ใช่สีอย่างเดียว) */
function RecurringBadge() {
  return (
    <span
      title="สร้างอัตโนมัติจากรายการประจำ"
      className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-800 ring-1 ring-inset ring-sky-200"
    >
      <span aria-hidden>↻</span>
      ประจำ
      <span className="sr-only"> (สร้างอัตโนมัติจากรายการประจำ)</span>
    </span>
  );
}

function Amount({ t }: { t: Transaction }) {
  const income = t.type === "income";
  return (
    <span className={`whitespace-nowrap font-semibold tabular-nums ${income ? "text-emerald-700" : "text-rose-600"}`}>
      {income ? "+" : "−"}
      {formatTHB(t.amount)}
    </span>
  );
}
