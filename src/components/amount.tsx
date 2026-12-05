"use client";

import { useSyncExternalStore } from "react";

import { getServerSnapshot, getSnapshot, subscribe } from "@/components/privacy-store";
import { cn } from "@/lib/cn";
import { formatTHB } from "@/lib/format";

/**
 * แสดงจำนวนเงิน (บาท) — ซ่อนได้ด้วยปุ่มใน header
 * - ซ่อนด้วย CSS (html[data-privacy="on"] .amt ใน globals.css) ตั้งแต่ก่อน hydrate จึงไม่แว้บยอดตอนโหลดหน้า
 * - หลัง hydrate ซ่อนจาก screen reader ด้วย (aria-hidden + ข้อความ "ซ่อนยอดเงินอยู่")
 * - ตัวเลขตรงหลัก (tabular-nums) ใช้ได้กับทุกที่
 * sign: "auto" ใส่ + / − ตามประเภท (รายรับ/รายจ่าย) · ไม่ใส่ = แสดงตัวเลขเฉยๆ
 */
export function Amount({
  value,
  type,
  className,
}: {
  value: number | string;
  /** รายรับ → +, รายจ่าย → − (ไม่ระบุ = ไม่ใส่เครื่องหมาย) */
  type?: "income" | "expense";
  className?: string;
}) {
  const hidden = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const sign = type === "income" ? "+" : type === "expense" ? "−" : "";
  return (
    <>
      <span className={cn("amt money whitespace-nowrap", className)} aria-hidden={hidden || undefined}>
        {sign}
        {formatTHB(value)}
      </span>
      {hidden && <span className="sr-only">ซ่อนยอดเงินอยู่</span>}
    </>
  );
}
