"use client";

import { useState, useTransition, type FormEvent } from "react";

import { CategoryGlyph, CategoryTile } from "@/components/category-tile";
import { Modal } from "@/components/modal";
import { Button } from "@/components/ui/button";
import { controlClass } from "@/components/ui/field";
import { ErrorIcon, CheckIcon } from "@/components/ui/icons";
import { Notice } from "@/components/ui/notice";
import { useToast } from "@/components/ui/toast";
import {
  CATEGORY_COLORS,
  CATEGORY_COLOR_NAMES,
  CATEGORY_ICON_KEYS,
  CATEGORY_ICON_LABELS,
  colorKeyToSlot,
  isCategoryColor,
  isSelectableIcon,
} from "@/lib/category-style";
import { cn } from "@/lib/cn";
import { MAX_CATEGORY_NAME_LENGTH, type CategoryField } from "@/lib/validation/category";
import type { Category } from "@/types/database";

import { createCategory, updateCategory, type CategoryResult } from "./actions";

type FormState = { mode: "create" } | { mode: "edit"; category: Category } | null;

export function CategoryFormModal({
  state,
  categories,
  slots,
  onClose,
}: {
  state: FormState;
  categories: Category[];
  slots: Record<string, number>;
  onClose: () => void;
}) {
  const title = state?.mode === "edit" ? "แก้ไขหมวดหมู่" : "เพิ่มหมวดหมู่";
  return (
    <Modal open={state !== null} title={title} onClose={onClose}>
      {state && (
        <CategoryForm
          // เปลี่ยนหมวด/โหมด → ล้างสถานะฟอร์มทั้งหมด
          key={state.mode === "edit" ? state.category.id : "new"}
          category={state.mode === "edit" ? state.category : null}
          categories={categories}
          slots={slots}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}

const swatch = "relative flex size-10 cursor-pointer items-center justify-center rounded-full border-2 transition-transform has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-600/50 has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-surface";

export function CategoryForm({
  category,
  categories,
  slots,
  onClose,
}: {
  category: Category | null;
  categories: Category[];
  slots: Record<string, number>;
  onClose: () => void;
}) {
  const isEdit = category !== null;
  const toast = useToast();
  const [name, setName] = useState(category?.name ?? "");
  const [type, setType] = useState<"income" | "expense">(category?.type ?? "expense");
  const [color, setColor] = useState<string>(isCategoryColor(category?.color) ? category!.color! : "");
  const [icon, setIcon] = useState<string>(isSelectableIcon(category?.icon) ? category!.icon! : "");
  const [result, setResult] = useState<CategoryResult | null>(null);
  const [pending, startTransition] = useTransition();

  const fieldError = (f: CategoryField) => (result && !result.ok ? result.fieldErrors?.[f] : undefined);

  // สีที่เลือกซ้ำกับหมวดอื่นของประเภทเดียวกัน (อนุญาต แต่เตือน — กราฟจะแยกสองหมวดนี้ด้วยสีไม่ได้)
  const chosenSlot = colorKeyToSlot(color);
  const sameColor =
    chosenSlot === null
      ? []
      : categories.filter((c) => c.id !== category?.id && c.type === type && slots[c.id] === chosenSlot).map((c) => c.name);

  // สีของตัวอย่าง: ที่เลือก → ไม่งั้นสีอัตโนมัติเดิมของหมวด (ถ้ามี)
  const previewSlot = chosenSlot ?? (category && !isCategoryColor(category.color) ? (slots[category.id] ?? null) : null);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await (isEdit ? updateCategory(formData) : createCategory(formData));
      setResult(res);
      if (!res.ok) return;
      toast.show({ tone: "success", title: isEdit ? "บันทึกการแก้ไขแล้ว" : "เพิ่มหมวดหมู่แล้ว", description: name.trim() });
      onClose();
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {category && <input type="hidden" name="id" value={category.id} />}
      {result && !result.ok && result.error && <Notice tone="danger">{result.error}</Notice>}

      <div className="flex items-center gap-3 rounded-xl bg-sunken p-3">
        <CategoryTile name={name || "ตัวอย่าง"} type={type} slot={previewSlot} icon={icon || null} />
        <p className="min-w-0 truncate font-medium text-ink">{name.trim() || "ชื่อหมวดหมู่"}</p>
        <span className="sr-only">(ตัวอย่างที่แสดงในรายการ)</span>
      </div>

      <div>
        <label htmlFor="cat-name" className="block text-sm font-medium text-ink">
          ชื่อหมวดหมู่
        </label>
        <input
          id="cat-name"
          name="name"
          autoFocus
          autoComplete="off"
          maxLength={MAX_CATEGORY_NAME_LENGTH}
          placeholder="เช่น กาแฟ, ค่าโทรศัพท์"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={Boolean(fieldError("name"))}
          aria-describedby={fieldError("name") ? "cat-name-error" : undefined}
          className={cn(controlClass, "mt-1")}
        />
        <FieldError id="cat-name-error" message={fieldError("name")} />
      </div>

      {isEdit ? (
        <p className="text-sm text-ink-soft">
          ประเภท: <strong className="text-ink">{type === "income" ? "รายรับ" : "รายจ่าย"}</strong> (เปลี่ยนประเภทไม่ได้ เพราะรายการเดิมผูกกับประเภทนี้)
        </p>
      ) : (
        <fieldset>
          <legend className="text-sm font-medium text-ink">ประเภท</legend>
          <div className="mt-1 grid grid-cols-2 gap-2">
            {(["expense", "income"] as const).map((t) => (
              <label
                key={t}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center justify-center rounded-xl border-2 px-3 text-sm font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-600/40",
                  type === t ? "border-brand-600 bg-brand-100 text-brand-800" : "border-line-strong text-ink-soft hover:bg-sunken",
                )}
              >
                <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} className="sr-only" />
                {t === "expense" ? "รายจ่าย" : "รายรับ"}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend className="text-sm font-medium text-ink">สี</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          <label
            className={cn(
              "flex min-h-10 cursor-pointer items-center rounded-full border-2 px-3 text-sm font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-600/50",
              color === "" ? "border-brand-600 bg-brand-100 text-brand-800" : "border-line-strong text-ink-soft hover:bg-sunken",
            )}
          >
            <input type="radio" name="color" value="" checked={color === ""} onChange={() => setColor("")} className="sr-only" />
            อัตโนมัติ
          </label>
          {CATEGORY_COLORS.map((c, slot) => {
            const selected = color === c;
            return (
              <label
                key={c}
                title={CATEGORY_COLOR_NAMES[c]}
                className={cn(swatch, selected ? "border-ink" : "border-transparent hover:scale-105")}
                style={{ backgroundColor: `var(--cat-${slot})` }}
              >
                <input type="radio" name="color" value={c} checked={selected} onChange={() => setColor(c)} className="sr-only" />
                <span className="sr-only">{CATEGORY_COLOR_NAMES[c]}</span>
                {/* เครื่องหมายถูกบอกตัวที่เลือก (ไม่พึ่งสีอย่างเดียว) */}
                {selected && <CheckIcon aria-hidden className="size-5 text-[#ffffff] drop-shadow-[0_0_2px_rgba(0,0,0,0.7)]" />}
              </label>
            );
          })}
        </div>
        {sameColor.length > 0 && (
          <p className="mt-2 text-sm text-warning-900" role="status">
            สีนี้ตรงกับหมวด {sameColor.join(", ")} — ในกราฟจะแยกสองหมวดนี้ด้วยสีไม่ได้ (ดูชื่อในตารางข้างกราฟแทน)
          </p>
        )}
        <FieldError id="cat-color-error" message={fieldError("color")} />
      </fieldset>

      <fieldset>
        <legend className="text-sm font-medium text-ink">ไอคอน</legend>
        <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6">
          <label
            className={cn(
              "flex min-h-12 cursor-pointer flex-col items-center justify-center rounded-xl border-2 px-1 text-center text-xs font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-600/50",
              icon === "" ? "border-brand-600 bg-brand-100 text-brand-800" : "border-line-strong text-ink-soft hover:bg-sunken",
            )}
          >
            <input type="radio" name="icon" value="" checked={icon === ""} onChange={() => setIcon("")} className="sr-only" />
            อัตโนมัติ
            <span className="sr-only"> (เดาจากชื่อหมวด)</span>
          </label>
          {CATEGORY_ICON_KEYS.map((k) => {
            const selected = icon === k;
            return (
              <label
                key={k}
                title={CATEGORY_ICON_LABELS[k]}
                className={cn(
                  "flex min-h-12 cursor-pointer items-center justify-center rounded-xl border-2 text-ink has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-600/50",
                  selected ? "border-brand-600 bg-brand-100" : "border-line-strong hover:bg-sunken",
                )}
              >
                <input type="radio" name="icon" value={k} checked={selected} onChange={() => setIcon(k)} className="sr-only" />
                <CategoryGlyph iconKey={k} />
                <span className="sr-only">{CATEGORY_ICON_LABELS[k]}</span>
              </label>
            );
          })}
        </div>
        <FieldError id="cat-icon-error" message={fieldError("icon")} />
      </fieldset>

      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onClose} disabled={pending}>
          ยกเลิก
        </Button>
        <Button type="submit" className="flex-1" loading={pending} loadingLabel="กำลังบันทึก">
          {isEdit ? "บันทึกการแก้ไข" : "เพิ่มหมวดหมู่"}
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
