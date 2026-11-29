"use client";

import { useState, useTransition, type FormEvent } from "react";

import { MAX_NOTE_LENGTH, type TransactionType } from "@/lib/validation/transaction";
import type { RecurringField } from "@/lib/validation/recurring";
import type { Category, Recurring } from "@/types/database";

import { createRecurring, updateRecurring, type RecurringActionResult } from "./actions";

type Props = {
  categories: Category[];
  today: string;
  /** ถ้ามี = โหมดแก้ไข */
  recurring?: Recurring;
  onSaved?: () => void;
  onCancel?: () => void;
};

const TYPE_OPTIONS: { value: TransactionType; label: string; active: string }[] = [
  { value: "expense", label: "รายจ่าย", active: "border-rose-500 bg-rose-50 text-rose-700" },
  { value: "income", label: "รายรับ", active: "border-emerald-500 bg-emerald-50 text-emerald-700" },
];

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

const inputClass =
  "mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none transition placeholder:text-zinc-500 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 aria-[invalid=true]:border-red-500";

export function RecurringForm({ categories, today, recurring, onSaved, onCancel }: Props) {
  const isEdit = Boolean(recurring);
  const [type, setType] = useState<TransactionType>(recurring?.type ?? "expense");
  const [amount, setAmount] = useState(recurring ? String(recurring.amount) : "");
  const [categoryId, setCategoryId] = useState(recurring?.category_id ?? "");
  const [dayOfMonth, setDayOfMonth] = useState(String(recurring?.day_of_month ?? Number(today.slice(8, 10))));
  const [startDate, setStartDate] = useState(recurring?.start_date ?? today);
  const [endDate, setEndDate] = useState(recurring?.end_date ?? "");
  const [note, setNote] = useState(recurring?.note ?? "");
  const [result, setResult] = useState<RecurringActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const prefix = recurring?.id ?? "new-recurring";
  const id = (name: string) => `${prefix}-${name}`;
  const fieldError = (f: RecurringField) => (result && !result.ok ? result.fieldErrors?.[f] : undefined);
  const describedBy = (f: RecurringField, extra?: string) =>
    [fieldError(f) ? id(`${f}-error`) : null, extra].filter(Boolean).join(" ") || undefined;

  function changeType(next: TransactionType) {
    setType(next);
    if (!categories.some((c) => c.id === categoryId && c.type === next)) setCategoryId("");
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await (isEdit ? updateRecurring(formData) : createRecurring(formData));
      setResult(res);
      if (!res.ok) return;
      if (!isEdit) {
        setAmount("");
        setCategoryId("");
        setNote("");
        setEndDate("");
      }
      onSaved?.();
    });
  }

  const longMonthDay = Number(dayOfMonth) >= 29;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {recurring && <input type="hidden" name="id" value={recurring.id} />}

      {result && !result.ok && result.error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {result.error}
        </p>
      )}
      {result?.ok && !isEdit && (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          บันทึกรายการประจำแล้ว
          {result.generated ? ` · สร้างรายการที่ถึงกำหนดแล้ว ${result.generated} รายการ` : ""}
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

      <div className="grid gap-4 sm:grid-cols-2">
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
            aria-describedby={describedBy("amount")}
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
            aria-describedby={describedBy("categoryId")}
            className={inputClass}
          >
            <option value="">— ไม่ระบุหมวดหมู่ —</option>
            {categories
              .filter((c) => c.type === type)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
          <FieldError id={id("categoryId-error")} message={fieldError("categoryId")} />
        </div>
      </div>

      <div>
        <label htmlFor={id("day")} className="block text-sm font-medium text-zinc-700">
          วันที่ของเดือน
        </label>
        <select
          id={id("day")}
          name="dayOfMonth"
          value={dayOfMonth}
          onChange={(e) => setDayOfMonth(e.target.value)}
          aria-invalid={Boolean(fieldError("dayOfMonth"))}
          aria-describedby={describedBy("dayOfMonth", id("day-hint"))}
          className={inputClass}
        >
          {DAYS.map((d) => (
            <option key={d} value={d}>
              ทุกวันที่ {d}
            </option>
          ))}
        </select>
        <p id={id("day-hint")} className={`mt-1 text-xs ${longMonthDay ? "font-medium text-amber-800" : "text-zinc-500"}`}>
          {longMonthDay ? "ⓘ " : ""}ถ้าเลือกวันที่ 29–31 เดือนที่สั้นกว่าจะใช้วันสุดท้ายของเดือนแทน (เช่น ก.พ. → 28 หรือ 29, เม.ย. → 30)
        </p>
        <FieldError id={id("dayOfMonth-error")} message={fieldError("dayOfMonth")} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={id("start")} className="block text-sm font-medium text-zinc-700">
            วันเริ่ม
          </label>
          <input
            id={id("start")}
            name="startDate"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-invalid={Boolean(fieldError("startDate"))}
            aria-describedby={describedBy("startDate")}
            className={inputClass}
          />
          <FieldError id={id("startDate-error")} message={fieldError("startDate")} />
        </div>
        <div>
          <label htmlFor={id("end")} className="block text-sm font-medium text-zinc-700">
            วันสิ้นสุด <span className="font-normal text-zinc-500">(ไม่บังคับ)</span>
          </label>
          <input
            id={id("end")}
            name="endDate"
            type="date"
            min={startDate || undefined}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-invalid={Boolean(fieldError("endDate"))}
            aria-describedby={describedBy("endDate")}
            className={inputClass}
          />
          <FieldError id={id("endDate-error")} message={fieldError("endDate")} />
        </div>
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
          placeholder="เช่น ค่าเช่าห้อง, เงินเดือน"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          aria-invalid={Boolean(fieldError("note"))}
          aria-describedby={describedBy("note")}
          className={inputClass}
        />
        <FieldError id={id("note-error")} message={fieldError("note")} />
      </div>

      {isEdit && (
        <p className="text-xs text-zinc-500">
          การแก้ไขมีผลกับงวดถัดไปเท่านั้น รายการที่สร้างไปแล้วจะไม่ถูกเปลี่ยน
        </p>
      )}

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
          {isPending ? "กำลังบันทึก..." : isEdit ? "บันทึกการแก้ไข" : "เพิ่มรายการประจำ"}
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
