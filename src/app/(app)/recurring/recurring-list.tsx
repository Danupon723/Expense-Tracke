"use client";

import { useState, useTransition } from "react";

import { Amount } from "@/components/amount";
import { CategoryTile } from "@/components/category-tile";
import { Modal } from "@/components/modal";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { CalendarIcon, PauseIcon, RepeatIcon } from "@/components/ui/icons";
import { Notice } from "@/components/ui/notice";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { formatThaiDate, formatTHB } from "@/lib/format";
import { describeSchedule, nextOccurrence, relativeDays } from "@/lib/recurring";
import { staggerStyle } from "@/lib/stagger";
import type { Category, Recurring } from "@/types/database";

import { deleteRecurring, setRecurringActive } from "./actions";
import { RecurringForm } from "./recurring-form";

type Props = { items: Recurring[]; categories: Category[]; slots: Record<string, number>; today: string };

export function RecurringList({ items, categories, slots, today }: Props) {
  const [editing, setEditing] = useState<Recurring | null>(null);
  const [deleting, setDeleting] = useState<Recurring | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [isDeleting, startDelete] = useTransition();
  const [, startToggle] = useTransition();
  const toast = useToast();

  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const nameOf = (r: Recurring) => (r.category_id && categoryName.get(r.category_id)) || "ไม่ระบุหมวดหมู่";
  const iconOf = (r: Recurring) => (r.category_id ? (categories.find((c) => c.id === r.category_id)?.icon ?? null) : null);
  const slotOf = (r: Recurring) => (r.category_id ? (slots[r.category_id] ?? null) : null);

  function toggle(r: Recurring) {
    setTogglingId(r.id);
    setError(null);
    startToggle(async () => {
      const res = await setRecurringActive(r.id, !r.is_active);
      if (!res.ok) setError(res.error ?? "เปลี่ยนสถานะไม่สำเร็จ ลองอีกครั้ง");
      else toast.show({ tone: "success", title: r.is_active ? "ปิดรายการประจำแล้ว" : "เปิดรายการประจำแล้ว", description: nameOf(r) });
      setTogglingId(null);
    });
  }

  function confirmDelete() {
    if (!deleting) return;
    const id = deleting.id;
    startDelete(async () => {
      const res = await deleteRecurring(id);
      if (res.ok) {
        setError(null);
        toast.show({ tone: "success", title: "ลบรายการประจำแล้ว" });
      } else {
        setError(res.error ?? "ลบไม่สำเร็จ ลองอีกครั้ง");
      }
      setDeleting(null);
    });
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<RepeatIcon className="size-6" />}
        title="ยังไม่มีรายการประจำ"
        description="เพิ่มรายการที่เกิดทุกเดือน เช่น เงินเดือน ค่าเช่า ค่าโทรศัพท์ — ระบบจะบันทึกให้อัตโนมัติเมื่อถึงกำหนด ไม่ต้องกรอกซ้ำ"
      />
    );
  }

  return (
    <>
      {error && <Notice tone="danger" className="mb-3">{error}</Notice>}

      <ul className="space-y-3">
        {items.map((r, i) => {
          const next = nextOccurrence(r, today);
          const ended = r.is_active && !next;
          const income = r.type === "income";
          const label = `${nameOf(r)} ${formatTHB(r.amount)}`;
          return (
            <li
              key={r.id}
              style={staggerStyle(i)}
              className={cn(
                "stagger lift rounded-2xl border bg-surface p-4 shadow-card sm:p-5",
                r.is_active && !ended ? "border-line" : "border-dashed border-line-strong shadow-none",
              )}
            >
              <div className="flex items-start gap-3">
                <CategoryTile name={nameOf(r)} type={r.type} slot={slotOf(r)} icon={iconOf(r)} className={cn(!r.is_active && "opacity-60")} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-medium text-ink">
                    {nameOf(r)}
                    <Badge tone={income ? "income" : "expense"}>{income ? "รายรับ" : "รายจ่าย"}</Badge>
                    {/* สถานะ: ไอคอน + ข้อความ เสมอ */}
                    {!r.is_active ? (
                      <Badge>
                        <PauseIcon className="size-3.5" /> ปิดใช้งาน
                      </Badge>
                    ) : ended ? (
                      <Badge tone="warning">สิ้นสุดแล้ว</Badge>
                    ) : (
                      <Badge tone="success">เปิดใช้งาน</Badge>
                    )}
                  </p>
                  <p className="mt-0.5 text-sm text-ink-soft">{describeSchedule(r.day_of_month)}</p>
                  {r.note && <p className="mt-1 break-words text-sm text-ink-soft">{r.note}</p>}
                </div>
                <span className={cn("text-lg font-semibold", income ? "text-income-700" : "text-expense-600")}>
                  <Amount value={r.amount} type={r.type} />
                </span>
              </div>

              {/* ถัดไปเมื่อไร — จุดที่คนอยากรู้ที่สุด จึงเด่นกว่าวันเริ่ม/สิ้นสุด */}
              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl bg-sunken px-3 py-2.5 text-sm">
                <p className="flex items-center gap-2 text-ink">
                  <CalendarIcon className="size-4 text-ink-soft" />
                  <span className="text-ink-soft">ครั้งถัดไป</span>
                  <span className="font-medium">
                    {!r.is_active ? "ไม่บันทึก (ปิดอยู่)" : ended ? "ไม่มีแล้ว" : `${formatThaiDate(next!)} (${relativeDays(next!, today)})`}
                  </span>
                </p>
                <p className="text-ink-soft">
                  เริ่ม {formatThaiDate(r.start_date)} · สิ้นสุด {r.end_date ? formatThaiDate(r.end_date) : "ไม่กำหนด"}
                </p>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex min-h-10 cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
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
                    className="relative h-6 w-11 rounded-full bg-zinc-500 transition-colors peer-checked:bg-brand-700 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-700 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-surface peer-disabled:opacity-60 after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
                  />
                  {togglingId === r.id ? "กำลังบันทึก..." : r.is_active ? "เปิดใช้งาน" : "ปิดใช้งาน"}
                </label>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setEditing(r)}
                    aria-label={`แก้ไข ${label}`}
                    className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-medium text-ink-soft transition-colors hover:bg-sunken hover:text-ink"
                  >
                    แก้ไข
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(r)}
                    aria-label={`ลบ ${label}`}
                    className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-medium text-danger-700 transition-colors hover:bg-danger-50"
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
            onSaved={() => {
              setEditing(null);
              toast.show({ tone: "success", title: "บันทึกการแก้ไขแล้ว" });
            }}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="ลบรายการประจำนี้?"
        description={
          deleting && (
            <p>
              <strong className="text-ink">{nameOf(deleting)}</strong> {formatTHB(deleting.amount)} (
              {describeSchedule(deleting.day_of_month)}) — รายการที่บันทึกไปแล้วจะยังอยู่ แต่จะไม่ถูกสร้างเพิ่มอีก
            </p>
          )
        }
        confirmLabel="ลบรายการประจำ"
        loading={isDeleting}
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
