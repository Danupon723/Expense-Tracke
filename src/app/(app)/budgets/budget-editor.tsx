"use client";

import { useState, useTransition, type FormEvent } from "react";

import { BudgetProgress } from "@/components/budget-progress";
import { CategoryTile } from "@/components/category-tile";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { controlClass } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { useToast } from "@/components/ui/toast";
import type { BudgetUsage } from "@/lib/budget";
import { formatTHB } from "@/lib/format";
import { staggerStyle } from "@/lib/stagger";

import { deleteBudget, saveBudget } from "./actions";

type Props = {
  categoryId: string;
  name: string;
  budget: { id: string; amount: number } | null;
  usage: BudgetUsage | null;
  /** ช่องสีของหมวด (ไว้ทำไอคอนหมวด) */
  slot?: number | null;
  icon?: string | null;
  /** ลำดับการ์ด (ไว้ทยอยแสดง) */
  index?: number;
};

/** 1 แถวต่อหมวดรายจ่าย: แสดงการใช้งบเดือนนี้ + ตั้ง/แก้/ลบงบ */
export function BudgetEditor({ categoryId, name, budget, usage, slot = null, icon = null, index = 0 }: Props) {
  const toast = useToast();
  const [amount, setAmount] = useState(budget ? budget.amount.toFixed(2) : "");
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isSaving, startSave] = useTransition();
  const [isDeleting, startDelete] = useTransition();

  const inputId = `budget-${categoryId}`;
  const messageId = `${inputId}-message`;

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startSave(async () => {
      const res = await saveBudget(formData);
      if (res.ok) toast.show({ tone: "success", title: `บันทึกงบ${name}แล้ว` });
      setMessage(res.ok ? { kind: "success", text: "บันทึกงบแล้ว" } : { kind: "error", text: res.error });
    });
  }

  function handleDelete() {
    if (!budget) return;
    startDelete(async () => {
      const res = await deleteBudget(budget.id);
      if (res.ok) {
        setConfirmDelete(false);
        setAmount("");
        setMessage({ kind: "success", text: "ลบงบแล้ว" });
        toast.show({ tone: "success", title: `ลบงบ${name}แล้ว` });
      } else {
        setConfirmDelete(false);
        setMessage({ kind: "error", text: res.error });
      }
    });
  }

  return (
    <li style={staggerStyle(index)} className="stagger lift rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5">
      {usage ? (
        <BudgetProgress name={name} usage={usage} tileSlot={slot} tileIcon={icon} />
      ) : (
        <div className="flex items-center gap-3">
          <CategoryTile name={name} type="expense" slot={slot} icon={icon} />
          <span className="flex-1 font-medium text-ink">{name}</span>
          <span className="rounded-full bg-sunken px-2.5 py-0.5 text-xs font-medium text-zinc-700">ยังไม่ได้ตั้งงบ</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-4 flex flex-wrap items-end gap-2">
        <input type="hidden" name="categoryId" value={categoryId} />
        <div className="min-w-[10rem] flex-1">
          <label htmlFor={inputId} className="block text-sm font-medium text-zinc-700">
            งบต่อเดือน (บาท)
          </label>
          <input
            id={inputId}
            name="amount"
            inputMode="decimal"
            autoComplete="off"
            placeholder="เช่น 5000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-invalid={message?.kind === "error"}
            aria-describedby={message ? messageId : undefined}
            className={`mt-1 ${controlClass} money text-right`}
          />
        </div>
        <Button type="submit" loading={isSaving} loadingLabel="กำลังบันทึก">
          {budget ? "บันทึกการแก้ไข" : "ตั้งงบ"}
        </Button>
        {budget && (
          <Button variant="secondary" className="text-danger-700" onClick={() => setConfirmDelete(true)} aria-label={`ลบงบ${name}`}>
            ลบงบ
          </Button>
        )}
      </form>

      {message && (
        <div id={messageId} className="mt-3">
          <Notice tone={message.kind === "error" ? "danger" : "success"}>{message.text}</Notice>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title={`ลบงบ${name}?`}
        description={
          <p>
            {budget && <>งบ {formatTHB(budget.amount)}/เดือน จะถูกลบ — </>}รายการรับจ่ายของหมวดนี้จะไม่ถูกลบ
          </p>
        }
        confirmLabel="ลบงบ"
        loading={isDeleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
      />
    </li>
  );
}
