"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

import { getServerSnapshot, getSnapshot, subscribe } from "@/components/privacy-store";
import { cn } from "@/lib/cn";
import { formatTHB } from "@/lib/format";

const COUNT_UP_MS = 600;
/**
 * หน้าต่างเวลาที่อนุญาตให้นับขึ้น: เริ่มเมื่อ Amount ตัวแรกที่ขอ countUp mount (ตัวอื่นที่ mount พร้อมกันก็นับด้วย)
 * หลังจากนั้นเปลี่ยนหน้า/เปลี่ยนเดือนจะไม่เล่นซ้ำ (ระดับ module = ต่อการโหลดหน้าเว็บ)
 */
let countUpWindowEnd = 0;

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
  countUp = false,
}: {
  value: number | string;
  /** รายรับ → +, รายจ่าย → − (ไม่ระบุ = ไม่ใส่เครื่องหมาย) */
  type?: "income" | "expense";
  className?: string;
  /** นับขึ้นจาก 0 (~600ms) ตอนโหลดหน้าครั้งแรกเท่านั้น — ข้ามถ้าผู้ใช้ตั้งลดการเคลื่อนไหว */
  countUp?: boolean;
}) {
  const textRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = textRef.current;
    if (!countUp || !el || !Number.isFinite(Number(value))) return;
    const now = performance.now();
    if (countUpWindowEnd === 0) countUpWindowEnd = now + 1000;
    if (now > countUpWindowEnd) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const target = Number(value);
    const start = performance.now();
    const prefix = type === "income" ? "+" : type === "expense" ? "−" : "";
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / COUNT_UP_MS);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      el.textContent = `${prefix}${formatTHB(Math.round(target * eased * 100) / 100)}`;
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    el.textContent = `${prefix}${formatTHB(0)}`;
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // เล่นครั้งเดียวตอน mount ครั้งแรก — ไม่ต้องเล่นซ้ำเมื่อ value เปลี่ยน
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const hidden = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const sign = type === "income" ? "+" : type === "expense" ? "−" : "";
  return (
    <>
      <span className={cn("amt money whitespace-nowrap", className)} aria-hidden={hidden || undefined}>
        <span ref={textRef}>{`${sign}${formatTHB(value)}`}</span>
      </span>
      {hidden && <span className="sr-only">ซ่อนยอดเงินอยู่</span>}
    </>
  );
}
