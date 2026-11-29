"use client";

import { useState, useTransition, type FormEvent } from "react";

import { BudgetProgress } from "@/components/budget-progress";
import { Modal } from "@/components/modal";
import type { BudgetUsage } from "@/lib/budget";
import { formatTHB } from "@/lib/format";

import { deleteBudget, saveBudget } from "./actions";

type Props = {
  categoryId: string;
  name: string;
  budget: { id: string; amount: number } | null;
  usage: BudgetUsage | null;
};

/** 1 แถวต่อหมวดรายจ่าย: แสดงการใช้งบเดือนนี้ + ตั้ง/แก้/ลบงบ */
export function BudgetEditor({ categoryId, name, budget, usage }: Props) {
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
      } else {
        setConfirmDelete(false);
        setMessage({ kind: "error", text: res.error });
      }
    });
  }

  return (
    <li className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5">
      {usage ? (
        <BudgetProgress name={name} usage={usage} />
      ) : (
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-medium text-zinc-900">{name}</span>
          <span className="text-sm text-zinc-500">ยังไม่ได้ตั้งงบ</span>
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
            className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-right tabular-nums text-zinc-900 outline-none transition placeholder:text-zinc-500 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 aria-[invalid=true]:border-red-500"
          />
        </div>
        <button
          type="submit"
          disabled={isSaving}
          className="min-h-10 rounded-lg bg-emerald-700 px-4 font-medium text-white transition hover:bg-emerald-800 disabled:opacity-60"
        >
          {isSaving ? "กำลังบันทึก..." : budget ? "บันทึกการแก้ไข" : "ตั้งงบ"}
        </button>
        {budget && (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            aria-label={`ลบงบ${name}`}
            className="min-h-10 rounded-lg border border-zinc-300 px-4 font-medium text-red-700 transition hover:bg-red-50"
          >
            ลบงบ
          </button>
        )}
      </form>

      {message && (
        <p
          id={messageId}
          role={message.kind === "error" ? "alert" : "status"}
          className={`mt-2 text-sm ${message.kind === "error" ? "text-red-700" : "text-emerald-800"}`}
        >
          {message.text}
        </p>
      )}

      <Modal open={confirmDelete} title="ยืนยันการลบงบ" onClose={() => !isDeleting && setConfirmDelete(false)}>
        <div className="space-y-4">
          <p className="text-zinc-600">
            ต้องการลบงบ <strong className="text-zinc-900">{name}</strong>
            {budget && <> ({formatTHB(budget.amount)}/เดือน)</>} ใช่หรือไม่?
            <br />
            <span className="text-sm text-zinc-500">รายการรับจ่ายจะไม่ถูกลบ</span>
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              disabled={isDeleting}
              className="flex-1 rounded-lg border border-zinc-300 px-4 py-2.5 font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={isDeleting}
              className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 font-medium text-white hover:bg-red-700 disabled:opacity-60"
            >
              {isDeleting ? "กำลังลบ..." : "ลบงบ"}
            </button>
          </div>
        </div>
      </Modal>
    </li>
  );
}
