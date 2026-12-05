import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

import { ChevronDownIcon, ErrorIcon } from "./icons";

/** class ร่วมของช่องกรอก (ใช้ตรงๆ กับ element เดิมในฟอร์มที่ยังไม่ย้ายมาใช้คอมโพเนนต์ได้) */
export const controlClass =
  "block w-full min-h-11 rounded-lg border border-line-strong bg-surface px-3 py-2 text-ink outline-none transition placeholder:text-ink-faint focus:border-brand-600 focus:ring-2 focus:ring-brand-600/25 disabled:cursor-not-allowed disabled:bg-sunken disabled:text-ink-soft aria-[invalid=true]:border-danger-500 aria-[invalid=true]:focus:ring-danger-500/25";

type Shared = {
  label: string;
  hint?: ReactNode;
  /** มีค่า = ช่องไม่ถูกต้อง (แสดงข้อความ + ไอคอน ไม่ใช้สีอย่างเดียว) */
  error?: string;
};

/** ป้ายชื่อ + คำอธิบาย + ข้อความผิดพลาด ผูกกับช่องด้วย id/aria-describedby ให้ครบ */
function FieldShell({
  id,
  label,
  hint,
  error,
  required,
  children,
}: Shared & { id: string; required?: boolean; children: (a: { "aria-describedby"?: string; "aria-invalid"?: boolean }) => ReactNode }) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-zinc-700">
        {label}
        {required && (
          <span aria-hidden className="ml-0.5 text-danger-600">
            *
          </span>
        )}
      </label>
      {children({ "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
      {hint && !error && (
        <p id={hintId} className="mt-1 text-sm text-ink-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1 flex items-start gap-1.5 text-sm text-danger-600">
          <ErrorIcon className="mt-0.5 size-4" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

/**
 * ช่องกรอกข้อความ/ตัวเลข/วันที่ — type="date" ใช้ตัวเลือกวันที่ของ browser (รองรับคีย์บอร์ดและมือถือ)
 * ตัวเลขเงินให้ใส่ inputMode="decimal" และ numeric (ตรงหลักด้วย tabular-nums)
 */
export function Input({
  label,
  hint,
  error,
  numeric,
  className,
  id: idProp,
  ...rest
}: Shared & { numeric?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={rest.required}>
      {(a11y) => (
        <input id={id} className={cn(controlClass, numeric && "money text-right", className)} {...a11y} {...rest} />
      )}
    </FieldShell>
  );
}

export function Select({
  label,
  hint,
  error,
  className,
  id: idProp,
  children,
  ...rest
}: Shared & SelectHTMLAttributes<HTMLSelectElement>) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={rest.required}>
      {(a11y) => (
        <div className="relative">
          <select id={id} className={cn(controlClass, "appearance-none pr-10", className)} {...a11y} {...rest}>
            {children}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft" />
        </div>
      )}
    </FieldShell>
  );
}

export function Textarea({
  label,
  hint,
  error,
  className,
  id: idProp,
  ...rest
}: Shared & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={rest.required}>
      {(a11y) => <textarea id={id} rows={3} className={cn(controlClass, "resize-y", className)} {...a11y} {...rest} />}
    </FieldShell>
  );
}
