"use client";

import { useState } from "react";

import { CategoryTile } from "@/components/category-tile";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PlusIcon } from "@/components/ui/icons";
import { CATEGORY_COLOR_NAMES, isCategoryColor } from "@/lib/category-style";
import { staggerStyle } from "@/lib/stagger";
import type { Category } from "@/types/database";

import { CategoryFormModal } from "./category-form";
import { DeleteCategoryModal } from "./delete-category";

type Props = {
  categories: Category[];
  /** categoryId → ช่องสี 0–7 ที่ใช้อยู่จริง (ตามที่เลือก หรืออัตโนมัติ) */
  slots: Record<string, number>;
};

const SECTIONS = [
  { type: "expense", title: "หมวดรายจ่าย" },
  { type: "income", title: "หมวดรายรับ" },
] as const;

/** รายการหมวดหมู่แยกตามประเภท + เพิ่ม/แก้ไข/ลบ */
export function CategoryManager({ categories, slots }: Props) {
  const [form, setForm] = useState<{ mode: "create" } | { mode: "edit"; category: Category } | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setForm({ mode: "create" })} aria-haspopup="dialog">
          <PlusIcon /> เพิ่มหมวดหมู่
        </Button>
      </div>

      {categories.length === 0 && (
        <EmptyState
          title="ยังไม่มีหมวดหมู่"
          description="สร้างหมวดหมู่แรกของคุณ แล้วใช้จัดกลุ่มรายการ ดูกราฟสัดส่วน และตั้งงบประมาณ"
          action={<Button onClick={() => setForm({ mode: "create" })}><PlusIcon /> เพิ่มหมวดหมู่</Button>}
        />
      )}

      <div className="space-y-8">
        {SECTIONS.map(({ type, title }) => {
          const items = categories.filter((c) => c.type === type);
          if (items.length === 0) return null;
          return (
            <section key={type} aria-labelledby={`cat-${type}`}>
              <h2 id={`cat-${type}`} className="mb-3 text-lg font-semibold text-ink">
                {title} <span className="text-base font-normal text-ink-soft">({items.length})</span>
              </h2>
              <ul className="grid gap-3 md:grid-cols-2">
                {items.map((c, i) => {
                  const slot = slots[c.id] ?? null;
                  const colorName = isCategoryColor(c.color) ? CATEGORY_COLOR_NAMES[c.color] : null;
                  return (
                    <li key={c.id} style={staggerStyle(i)} className="stagger">
                      <Card className="flex items-center gap-3 p-4">
                        <CategoryTile name={c.name} type={c.type} slot={slot} icon={c.icon} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-ink" title={c.name}>
                            {c.name}
                          </p>
                          <p className="text-sm text-ink-soft">{colorName ? `สี${colorName}` : "สีอัตโนมัติ"}</p>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <button
                            type="button"
                            onClick={() => setForm({ mode: "edit", category: c })}
                            aria-label={`แก้ไขหมวดหมู่ ${c.name}`}
                            aria-haspopup="dialog"
                            className="press inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-medium text-ink-soft hover:bg-sunken hover:text-ink"
                          >
                            แก้ไข
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleting(c)}
                            aria-label={`ลบหมวดหมู่ ${c.name}`}
                            aria-haspopup="dialog"
                            className="press inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-medium text-danger-700 hover:bg-danger-50"
                          >
                            ลบ
                          </button>
                        </div>
                      </Card>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      <CategoryFormModal
        state={form}
        categories={categories}
        slots={slots}
        onClose={() => setForm(null)}
      />
      <DeleteCategoryModal category={deleting} categories={categories} onClose={() => setDeleting(null)} />
    </>
  );
}

