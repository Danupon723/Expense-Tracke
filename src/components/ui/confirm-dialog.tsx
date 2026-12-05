"use client";

import type { ReactNode } from "react";

import { Modal } from "@/components/modal";

import { Button } from "./button";

/**
 * กล่องยืนยันการกระทำ — focus เริ่มที่ปุ่ม "ยกเลิก" (ตัวเลือกปลอดภัย) กันกด Enter ลบโดยไม่ตั้งใจ
 * ป้ายปุ่มยืนยันต้องบอกสิ่งที่จะเกิด เช่น "ลบรายการ" (ไม่ใช้ "ตกลง")
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "ยกเลิก",
  tone = "danger",
  loading = false,
  error,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  loading?: boolean;
  /** ข้อความผิดพลาดจากการยืนยัน (แสดงในกล่อง) */
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} title={title} size="sm" onClose={() => !loading && onCancel()}>
      {description && <div className="text-sm text-ink-soft">{description}</div>}
      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-700">
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" autoFocus disabled={loading} onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button variant={tone === "danger" ? "danger" : "primary"} loading={loading} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
