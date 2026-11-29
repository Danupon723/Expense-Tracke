"use client";

import { useState, useTransition, type FormEvent } from "react";

import { MAX_NOTE_LENGTH, type TransactionField, type TransactionType } from "@/lib/validation/transaction";
import type { Category, Transaction } from "@/types/database";

import { createTransaction, updateTransaction, type ActionResult } from "./actions";

type Props = {
  categories: Category[];
  today: string;
  /** ถ้ามี = โหมดแก้ไข */
  transaction?: Transaction;
  onSaved?: () => void;
  onCancel?: () => void;
};

const TYPE_OPTIONS: { value: TransactionType; label: string; active: string }[] = [
  { value: "expense", label: "รายจ่าย", active: "border-rose-500 bg-rose-50 text-rose-700" },
  { value: "income", label: "รายรับ", active: "border-emerald-500 bg-emerald-50 text-emerald-700" },
];

const inputClass =
  "mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none transition placeholder:text-zinc-500 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 aria-[invalid=true]:border-red-500";

export function TransactionForm({ categories, today, transaction, onSaved, onCancel }: Props) {
  const isEdit = Boolean(transaction);
  const [type, setType] = useState<TransactionType>(transaction?.type ?? "expense");
  const [amount, setAmount] = useState(transaction ? String(transaction.amount) : "");
  const [categoryId, setCategoryId] = useState(transaction?.category_id ?? "");
  const [occurredOn, setOccurredOn] = useState(transaction?.occurred_on ?? today);
  const [note, setNote] = useState(transaction?.note ?? "");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const visibleCategories = categories.filter((c) => c.type === type);
  const fieldError = (f: TransactionField) =>
    result && !result.ok ? result.fieldErrors?.[f] : undefined;

  function changeType(next: TransactionType) {
    setType(next);
    // หมวดเดิมเป็นของอีกประเภท → ล้างทิ้ง
    if (!categories.some((c) => c.id === categoryId && c.type === next)) setCategoryId("");
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await (isEdit ? updateTransaction(formData) : createTransaction(formData));
      setResult(res);
      if (!res.ok) return;
      if (!isEdit) {
        // เก็บประเภทและวันที่ไว้ เผื่อบันทึกหลายรายการติดกัน
        setAmount("");
        setCategoryId("");
        setNote("");
      }
      onSaved?.();
    });
  }

  const id = (name: string) => `${transaction?.id ?? "new"}-${name}`;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {transaction && <input type="hidden" name="id" value={transaction.id} />}

      {result && !result.ok && result.error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {result.error}
        </p>
      )}
      {result?.ok && !isEdit && (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          บันทึกรายการแล้ว
        </p>
      )}

      <fieldset>
        <legend className="text-sm font-medium text-zinc-700">ประเภท</legend>
        <div className="mt-1 grid grid-cols-2 gap-2">
          {TYPE_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className={`cursor-pointer rounded-lg border px-3 py-2 text-center text-sm font-medium transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-emerald-600/30 ${
                type === opt.value ? opt.active : "border-zinc-300 text-zinc-600 hover:bg-zinc-50"
              }`}
            >
              <input
                type="radio"
                name="type"
                value={opt.value}
                checked={type === opt.value}
                onChange={() => changeType(opt.value)}
                className="sr-only"
              />
              {opt.label}
            </label>
          ))}
        </div>
        <FieldError id={id("type-error")} message={fieldError("type")} />
      </fieldset>

      <div>
        <label htmlFor={id("amount")} className="block text-sm font-medium text-zinc-700">
          จำนวนเงิน (บาท)
        </label>
        <input
          id={id("amount")}
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          aria-invalid={Boolean(fieldError("amount"))}
          aria-describedby={fieldError("amount") ? id("amount-error") : undefined}
          className={`${inputClass} text-right tabular-nums`}
        />
        <FieldError id={id("amount-error")} message={fieldError("amount")} />
      </div>

      <div>
        <label htmlFor={id("category")} className="block text-sm font-medium text-zinc-700">
          หมวดหมู่
        </label>
        <select
          id={id("category")}
          name="categoryId"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          aria-invalid={Boolean(fieldError("categoryId"))}
          aria-describedby={fieldError("categoryId") ? id("category-error") : undefined}
          className={inputClass}
        >
          <option value="">— ไม่ระบุหมวดหมู่ —</option>
          {visibleCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <FieldError id={id("category-error")} message={fieldError("categoryId")} />
      </div>

      <div>
        <label htmlFor={id("date")} className="block text-sm font-medium text-zinc-700">
          วันที่
        </label>
        <input
          id={id("date")}
          name="occurredOn"
          type="date"
          value={occurredOn}
          onChange={(e) => setOccurredOn(e.target.value)}
          aria-invalid={Boolean(fieldError("occurredOn"))}
          aria-describedby={fieldError("occurredOn") ? id("date-error") : undefined}
          className={inputClass}
        />
        <FieldError id={id("date-error")} message={fieldError("occurredOn")} />
      </div>

      <div>
        <label htmlFor={id("note")} className="block text-sm font-medium text-zinc-700">
          บันทึกช่วยจำ <span className="font-normal text-zinc-500">(ไม่บังคับ)</span>
        </label>
        <textarea
          id={id("note")}
          name="note"
          rows={2}
          maxLength={MAX_NOTE_LENGTH}
          placeholder="เช่น ข้าวกลางวัน"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          aria-invalid={Boolean(fieldError("note"))}
          aria-describedby={fieldError("note") ? id("note-error") : undefined}
          className={inputClass}
        />
        <FieldError id={id("note-error")} message={fieldError("note")} />
      </div>

      <div className="flex gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isPending}
            className="flex-1 rounded-lg border border-zinc-300 px-4 py-2.5 font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-60"
          >
            ยกเลิก
          </button>
        )}
        <button
          type="submit"
          disabled={isPending}
          className="flex-1 rounded-lg bg-emerald-700 px-4 py-2.5 font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "กำลังบันทึก..." : isEdit ? "บันทึกการแก้ไข" : "เพิ่มรายการ"}
        </button>
      </div>
    </form>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-sm text-red-600">
      {message}
    </p>
  );
}
