"use client";

import { useState, useTransition } from "react";

import { Modal } from "@/components/modal";
import { formatThaiDate, formatTHB } from "@/lib/format";
import { describeSchedule, nextOccurrence } from "@/lib/recurring";
import type { Category, Recurring } from "@/types/database";

import { deleteRecurring, setRecurringActive } from "./actions";
import { RecurringForm } from "./recurring-form";

type Props = { items: Recurring[]; categories: Category[]; today: string };

export function RecurringList({ items, categories, today }: Props) {
  const [editing, setEditing] = useState<Recurring | null>(null);
  const [deleting, setDeleting] = useState<Recurring | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [isDeleting, startDelete] = useTransition();
  const [, startToggle] = useTransition();

  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const nameOf = (r: Recurring) => (r.category_id && categoryName.get(r.category_id)) || "ไม่ระบุหมวดหมู่";

  function toggle(r: Recurring) {
    setTogglingId(r.id);
    setError(null);
    startToggle(async () => {
      const res = await setRecurringActive(r.id, !r.is_active);
      if (!res.ok) setError(res.error ?? "เปลี่ยนสถานะไม่สำเร็จ");
      setTogglingId(null);
    });
  }

  function confirmDelete() {
    if (!deleting) return;
    const id = deleting.id;
    startDelete(async () => {
      const res = await deleteRecurring(id);
      if (res.ok) {
        setDeleting(null);
        setError(null);
      } else {
        setError(res.error ?? "ลบไม่สำเร็จ");
        setDeleting(null);
      }
    });
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
        <p className="text-lg font-medium text-zinc-700">ยังไม่มีรายการประจำ</p>
        <p className="mt-1 text-sm text-zinc-500">
          เพิ่มรายการที่เกิดทุกเดือน เช่น เงินเดือน ค่าเช่า ค่าโทรศัพท์ ระบบจะบันทึกให้อัตโนมัติเมื่อถึงกำหนด
        </p>
      </div>
    );
  }

  return (
    <>
      {error && (
        <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <ul className="space-y-3">
        {items.map((r) => {
          const next = nextOccurrence(r, today);
          const ended = r.is_active && !next;
          const income = r.type === "income";
          const label = `${nameOf(r)} ${formatTHB(r.amount)}`;
          return (
            <li
              key={r.id}
              className={`rounded-2xl border bg-white p-4 sm:p-5 ${r.is_active ? "border-zinc-200" : "border-dashed border-zinc-300"}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-medium text-zinc-900">
                    {nameOf(r)}
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700">
                      {income ? "รายรับ" : "รายจ่าย"}
                    </span>
                    {!r.is_active && (
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600">
                        ⏸ ปิดใช้งาน
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-sm text-zinc-600">{describeSchedule(r.day_of_month)}</p>
                  {r.note && <p className="mt-1 break-words text-sm text-zinc-600">{r.note}</p>}
                </div>
                <span
                  className={`whitespace-nowrap text-lg font-semibold tabular-nums ${income ? "text-emerald-700" : "text-rose-600"}`}
                >
                  {income ? "+" : "−"}
                  {formatTHB(r.amount)}
                </span>
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-zinc-500">เริ่ม</dt>
                  <dd className="text-zinc-900">{formatThaiDate(r.start_date)}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">สิ้นสุด</dt>
                  <dd className="text-zinc-900">{r.end_date ? formatThaiDate(r.end_date) : "ไม่กำหนด"}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">ครั้งถัดไป</dt>
                  <dd className="text-zinc-900">
                    {!r.is_active ? "—" : ended ? "สิ้นสุดแล้ว" : formatThaiDate(next!)}
                  </dd>
                </div>
              </dl>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
                  <input
                    type="checkbox"
                    role="switch"
                    checked={r.is_active}
                    disabled={togglingId === r.id}
                    onChange={() => toggle(r)}
                    aria-label={`เปิดใช้งาน ${label}`}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden
                    className="relative h-6 w-11 rounded-full bg-zinc-300 transition peer-checked:bg-emerald-700 peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-700 peer-focus-visible:ring-offset-2 peer-disabled:opacity-60 after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5"
                  />
                  {togglingId === r.id ? "กำลังบันทึก..." : r.is_active ? "เปิดใช้งาน" : "ปิดใช้งาน"}
                </label>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setEditing(r)}
                    aria-label={`แก้ไข ${label}`}
                    className="inline-flex min-h-9 items-center rounded-md px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
                  >
                    แก้ไข
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(r)}
                    aria-label={`ลบ ${label}`}
                    className="inline-flex min-h-9 items-center rounded-md px-3 text-sm font-medium text-red-700 hover:bg-red-50"
                  >
                    ลบ
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <Modal open={editing !== null} title="แก้ไขรายการประจำ" onClose={() => setEditing(null)}>
        {editing && (
          <RecurringForm
            key={editing.id}
            recurring={editing}
            categories={categories}
            today={today}
            onSaved={() => setEditing(null)}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      <Modal open={deleting !== null} title="ยืนยันการลบรายการประจำ" onClose={() => !isDeleting && setDeleting(null)}>
        {deleting && (
          <div className="space-y-4">
            <p className="text-zinc-600">
              ต้องการลบรายการประจำ <strong className="text-zinc-900">{nameOf(deleting)}</strong>{" "}
              {formatTHB(deleting.amount)} ({describeSchedule(deleting.day_of_month)}) ใช่หรือไม่?
              <br />
              <span className="text-sm text-zinc-500">
                รายการที่บันทึกไปแล้วจะยังอยู่ แต่จะไม่ถูกสร้างเพิ่มอีก
              </span>
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleting(null)}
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
                {isDeleting ? "กำลังลบ..." : "ลบรายการประจำ"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
