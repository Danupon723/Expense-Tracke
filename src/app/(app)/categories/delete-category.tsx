"use client";

import { useState, useTransition } from "react";

import { Modal } from "@/components/modal";
import { Button } from "@/components/ui/button";
import { controlClass } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { deleteWarnings, hasUsage, moveTargets, usageSummary, type CategoryUsage } from "@/lib/category-delete";
import { cn } from "@/lib/cn";
import type { Category } from "@/types/database";

import { deleteCategory, getCategoryUsage } from "./actions";

export function DeleteCategoryModal({
  category,
  categories,
  onClose,
}: {
  category: Category | null;
  categories: Category[];
  onClose: () => void;
}) {
  return (
    <Modal open={category !== null} title="ลบหมวดหมู่" onClose={onClose}>
      {category && <DeleteBody key={category.id} category={category} categories={categories} onClose={onClose} />}
    </Modal>
  );
}

type Usage = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; usage: CategoryUsage };

function DeleteBody({ category, categories, onClose }: { category: Category; categories: Category[]; onClose: () => void }) {
  const toast = useToast();
  const targets = moveTargets(categories, category);
  const [usageState, setUsageState] = useState<Usage>({ status: "loading" });
  // เริ่มโหลดจำนวนรายการที่ผูกกับหมวดทันทีที่เปิด (ตอน mount ครั้งเดียวผ่าน lazy initializer ของ useState)
  const [started] = useState(() => {
    getCategoryUsage(category.id).then((r) =>
      setUsageState(r.ok ? { status: "ready", usage: r.usage } : { status: "error", message: r.error }),
    );
    return true;
  });
  void started;

  const [moveTo, setMoveTo] = useState<string | null>(null); // null = ยังไม่เลือก (ใช้ค่าเริ่มต้นจากรายการ)
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (usageState.status === "loading") {
    return (
      <div role="status" aria-live="polite" className="space-y-3">
        <span className="sr-only">กำลังตรวจจำนวนรายการของหมวดนี้</span>
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-11" />
      </div>
    );
  }
  if (usageState.status === "error") {
    return (
      <div className="space-y-4">
        <Notice tone="danger">{usageState.message}</Notice>
        <Button variant="secondary" fullWidth onClick={onClose}>
          ปิด
        </Button>
      </div>
    );
  }

  const usage = usageState.usage;
  const used = hasUsage(usage);
  // มีรายการให้ย้าย → ค่าเริ่มต้น = ย้ายไปหมวดแรก (ปลอดภัยกว่าทำให้รายการไม่มีหมวด); ผู้ใช้เลือก "ไม่ย้าย" เองได้
  const selected = moveTo ?? (used && targets.length > 0 ? targets[0].id : "");
  const moving = selected !== "";
  const warnings = deleteWarnings(usage, moving);
  const summary = usageSummary(usage);

  function confirm() {
    const fd = new FormData();
    fd.set("id", category.id);
    fd.set("moveTo", selected);
    startTransition(async () => {
      const res = await deleteCategory(fd);
      if (res.ok) {
        toast.show({ tone: "success", title: "ลบหมวดหมู่แล้ว", description: category.name });
        onClose();
      } else {
        setError(res.fieldErrors?.moveTo ?? res.error ?? "ลบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
      }
    });
  }

  return (
    <div className="space-y-4">
      <p className="text-ink">
        ลบหมวดหมู่ <strong>{category.name}</strong>
        {summary ? <> ที่มี <strong>{summary}</strong> ผูกอยู่</> : " (ยังไม่มีรายการใช้หมวดนี้)"} ?
      </p>

      {used && (
        <div>
          <label htmlFor="move-to" className="block text-sm font-medium text-ink">
            ย้ายรายการไปหมวด
          </label>
          <select id="move-to" value={selected} onChange={(e) => setMoveTo(e.target.value)} className={cn(controlClass, "mt-1")}>
            {targets.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            <option value="">ไม่ย้าย — ให้รายการไม่มีหมวดหมู่</option>
          </select>
          {targets.length === 0 && (
            <p className="mt-1 text-sm text-ink-soft">ไม่มีหมวด{category.type === "income" ? "รายรับ" : "รายจ่าย"}อื่นให้ย้ายไป — สร้างหมวดใหม่ก่อนจึงจะย้ายได้</p>
          )}
        </div>
      )}

      {warnings.map((w) => (
        <Notice key={w} tone="warning">
          {w}
        </Notice>
      ))}
      {error && <Notice tone="danger">{error}</Notice>}

      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onClose} disabled={pending} autoFocus>
          ยกเลิก
        </Button>
        <Button variant="danger" className="flex-1" onClick={confirm} loading={pending} loadingLabel="กำลังลบ">
          {moving ? "ย้ายแล้วลบหมวด" : "ลบหมวดหมู่"}
        </Button>
      </div>
    </div>
  );
}
