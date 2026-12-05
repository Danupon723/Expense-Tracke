"use client";

import { useEffect, useState } from "react";

import { Modal } from "@/components/modal";
import { useToast } from "@/components/ui/toast";
import { TransactionForm } from "@/app/(app)/transactions/transaction-form";
import type { Category } from "@/types/database";

import { isQuickAddShortcut, QUICK_ADD_EVENT } from "./events";
import { QuickAddFab } from "./quick-add-trigger";

/**
 * ฟอร์มเพิ่มรายการแบบเร็ว — วางไว้ใน layout ครั้งเดียว ใช้ได้ทุกหน้า
 * เปิดจาก: ปุ่มหลัก (แถบบน), ปุ่มลอย (มือถือ), คีย์ลัด N · บันทึกแล้วปิดทันที + แจ้งผ่าน toast
 */
export function QuickAdd({
  categories,
  frequent,
  today,
}: {
  categories: Category[];
  frequent: { income: string[]; expense: string[] };
  today: string;
}) {
  const [open, setOpen] = useState(false);
  const toast = useToast();

  useEffect(() => {
    const show = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => {
      const dialogOpen = Boolean(document.querySelector("dialog[open]"));
      if (!isQuickAddShortcut(e, e.target as HTMLElement | null, dialogOpen)) return;
      e.preventDefault();
      setOpen(true);
    };
    window.addEventListener(QUICK_ADD_EVENT, show);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(QUICK_ADD_EVENT, show);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <>
      <QuickAddFab />
      <Modal open={open} title="เพิ่มรายการ" description="กรอกจำนวนเงินแล้วเลือกหมวด — บันทึกเสร็จกล่องนี้จะปิดเอง" onClose={() => setOpen(false)}>
        <TransactionForm
          categories={categories}
          today={today}
          // ประเภทตามที่จำไว้/เลือกในฟอร์ม → ส่งรายการหมวดที่ใช้บ่อยของทั้งสองประเภทรวมกัน (ฟอร์มกรองตามประเภทเอง)
          frequentIds={[...frequent.expense, ...frequent.income]}
          autoFocusAmount
          onSaved={() => {
            setOpen(false);
            toast.show({ tone: "success", title: "บันทึกรายการแล้ว" });
          }}
          onCancel={() => setOpen(false)}
        />
      </Modal>
    </>
  );
}
