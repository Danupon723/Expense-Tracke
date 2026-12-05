"use client";

import { useState, useTransition, type FormEvent } from "react";

import { addToAmount, formatAmountInput } from "@/lib/amount-input";
import { cn } from "@/lib/cn";
import { addDays } from "@/lib/group-days";
import { LAST_USED_KEY, parseLastUsed, resolveLastUsed, serializeLastUsed } from "@/lib/last-used";
import { splitByFrequency } from "@/lib/frequent";
import { MAX_NOTE_LENGTH, type TransactionField, type TransactionType } from "@/lib/validation/transaction";
import { Button } from "@/components/ui/button";
import { controlClass } from "@/components/ui/field";
import { ErrorIcon, ExpenseIcon, IncomeIcon } from "@/components/ui/icons";
import type { Category, Transaction } from "@/types/database";

import { createTransaction, updateTransaction, type ActionResult } from "./actions";

type Props = {
  categories: Category[];
  today: string;
  /** ถ้ามี = โหมดแก้ไข */
  transaction?: Transaction;
  /** id หมวดที่ใช้บ่อย (เรียงแล้ว) — แสดงเป็นปุ่มเลือกเร็วและจัดไว้บนสุดของรายการหมวด */
  frequentIds?: string[];
  /** ให้ช่องจำนวนเงินได้ focus ทันทีที่เปิด (ใช้ในฟอร์มเพิ่มแบบเร็ว) */
  autoFocusAmount?: boolean;
  onSaved?: () => void;
  onCancel?: () => void;
};

/** ปุ่มจำนวนเงินลัด */
const QUICK_AMOUNTS = [50, 100, 500] as const;

function readLastUsed() {
  try {
    return parseLastUsed(window.localStorage.getItem(LAST_USED_KEY));
  } catch {
    return null; // เช่น โหมดส่วนตัว/ปิด storage
  }
}

const TYPE_OPTIONS: { value: TransactionType; label: string; active: string }[] = [
  { value: "expense", label: "รายจ่าย", active: "border-expense-500 bg-expense-50 text-expense-700" },
  { value: "income", label: "รายรับ", active: "border-income-500 bg-income-50 text-income-700" },
];

const inputClass = `mt-1 ${controlClass}`;

/** ปุ่มเลือกเร็ว (chip) — ขนาดสัมผัส ≥ 36px, สถานะที่เลือกมีขอบ+พื้นเข้ม ไม่พึ่งสีอย่างเดียว (aria-pressed ด้วย) */
const chipClass = (active: boolean) =>
  cn(
    "inline-flex min-h-10 items-center rounded-full border px-3 text-sm font-medium transition-colors",
    active ? "border-brand-600 bg-brand-100 text-brand-800" : "border-line-strong bg-surface text-ink hover:bg-sunken",
  );

export function TransactionForm({ categories, today, transaction, frequentIds = [], autoFocusAmount, onSaved, onCancel }: Props) {
  const isEdit = Boolean(transaction);
  // ฟอร์มเพิ่มใหม่: เริ่มจากประเภท/หมวดล่าสุดที่ใช้ (ฟอร์มถูก mount ฝั่ง client เท่านั้น — ในกล่องโต้ตอบ — จึงอ่าน storage ตอนเริ่มได้)
  const [remembered] = useState(() => (transaction ? null : resolveLastUsed(readLastUsed(), categories)));
  const [type, setType] = useState<TransactionType>(transaction?.type ?? remembered?.type ?? "expense");
  const [amount, setAmount] = useState(transaction ? formatAmountInput(String(transaction.amount)) : "");
  const [categoryId, setCategoryId] = useState(transaction?.category_id ?? remembered?.categoryId ?? "");
  const [occurredOn, setOccurredOn] = useState(transaction?.occurred_on ?? today);
  const [note, setNote] = useState(transaction?.note ?? "");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const visibleCategories = categories.filter((c) => c.type === type);
  const { frequent, rest } = splitByFrequency(
    visibleCategories,
    frequentIds.filter((id) => visibleCategories.some((c) => c.id === id)),
  );
  const yesterday = addDays(today, -1);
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
        try {
          window.localStorage.setItem(LAST_USED_KEY, serializeLastUsed({ type, categoryId: categoryId || null }));
        } catch {
          /* เก็บไม่ได้ก็ไม่เป็นไร */
        }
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
        <p role="alert" className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-700">
          {result.error}
        </p>
      )}
      <fieldset>
        <legend className="text-sm font-medium text-ink">ประเภท</legend>
        <div className="mt-1 grid grid-cols-2 gap-2">
          {TYPE_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className={`flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2 text-center text-sm font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-600/40 ${
                type === opt.value ? opt.active : "border-line-strong text-ink-soft hover:bg-sunken"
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
              {opt.value === "income" ? <IncomeIcon className="size-4" /> : <ExpenseIcon className="size-4" />}
              {opt.label}
            </label>
          ))}
        </div>
        <FieldError id={id("type-error")} message={fieldError("type")} />
      </fieldset>

      <div>
        <label htmlFor={id("amount")} className="block text-sm font-medium text-ink">
          จำนวนเงิน (บาท)
        </label>
        <input
          id={id("amount")}
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          autoFocus={autoFocusAmount}
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(formatAmountInput(e.target.value))}
          aria-invalid={Boolean(fieldError("amount"))}
          aria-describedby={fieldError("amount") ? id("amount-error") : undefined}
          className={`${inputClass} text-right text-lg money`}
        />
        <FieldError id={id("amount-error")} message={fieldError("amount")} />
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="เพิ่มจำนวนเงินลัด">
          {QUICK_AMOUNTS.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setAmount((a) => addToAmount(a, n))}
              aria-label={`เพิ่ม ${n} บาท`}
              className={chipClass(false)}
            >
              +{n}
            </button>
          ))}
          {amount && (
            <button type="button" onClick={() => setAmount("")} className={cn(chipClass(false), "text-ink-soft")}>
              ล้าง
            </button>
          )}
        </div>
      </div>

      <div>
        <label htmlFor={id("category")} className="block text-sm font-medium text-ink">
          หมวดหมู่
        </label>
        {frequent.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-2" role="group" aria-label="หมวดหมู่ที่ใช้บ่อย">
            {frequent.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={categoryId === c.id}
                onClick={() => setCategoryId(categoryId === c.id ? "" : c.id)}
                className={chipClass(categoryId === c.id)}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}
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
          {frequent.length > 0 ? (
            <>
              <optgroup label="ใช้บ่อย">
                {frequent.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
              {rest.length > 0 && (
                <optgroup label="หมวดอื่นๆ">
                  {rest.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </>
          ) : (
            visibleCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))
          )}
        </select>
        <FieldError id={id("category-error")} message={fieldError("categoryId")} />
      </div>

      <div>
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={id("date")} className="block text-sm font-medium text-ink">
            วันที่
          </label>
          <div className="flex gap-2" role="group" aria-label="เลือกวันที่เร็ว">
            <button type="button" aria-pressed={occurredOn === today} onClick={() => setOccurredOn(today)} className={chipClass(occurredOn === today)}>
              วันนี้
            </button>
            <button type="button" aria-pressed={occurredOn === yesterday} onClick={() => setOccurredOn(yesterday)} className={chipClass(occurredOn === yesterday)}>
              เมื่อวาน
            </button>
          </div>
        </div>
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
        <label htmlFor={id("note")} className="block text-sm font-medium text-ink">
          บันทึกช่วยจำ <span className="font-normal text-ink-soft">(ไม่บังคับ)</span>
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
          <Button variant="secondary" className="flex-1" onClick={onCancel} disabled={isPending}>
            ยกเลิก
          </Button>
        )}
        <Button type="submit" className="flex-1" loading={isPending} loadingLabel="กำลังบันทึก">
          {isPending ? "กำลังบันทึก..." : isEdit ? "บันทึกการแก้ไข" : "เพิ่มรายการ"}
        </Button>
      </div>
    </form>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 flex items-start gap-1.5 text-sm text-danger-600">
      <ErrorIcon className="mt-0.5 size-4" />
      <span>{message}</span>
    </p>
  );
}
