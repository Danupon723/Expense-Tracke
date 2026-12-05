"use client";

import { useState } from "react";

import { Modal } from "@/components/modal";
import { Button } from "@/components/ui/button";
import { PlusIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import type { Category } from "@/types/database";

import { RecurringForm } from "./recurring-form";

/** ปุ่ม "เพิ่มรายการประจำ" สำหรับจอที่ไม่มีฟอร์มค้างด้านข้าง (< lg) */
export function AddRecurringButton({ categories, today }: { categories: Category[]; today: string }) {
  const [open, setOpen] = useState(false);
  const toast = useToast();
  return (
    <>
      <Button onClick={() => setOpen(true)} aria-haspopup="dialog">
        <PlusIcon /> เพิ่มรายการประจำ
      </Button>
      <Modal open={open} title="เพิ่มรายการประจำ" onClose={() => setOpen(false)}>
        <RecurringForm
          categories={categories}
          today={today}
          onSaved={() => {
            setOpen(false);
            toast.show({ tone: "success", title: "เพิ่มรายการประจำแล้ว" });
          }}
          onCancel={() => setOpen(false)}
        />
      </Modal>
    </>
  );
}
