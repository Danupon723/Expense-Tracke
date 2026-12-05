"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { buttonClass, Spinner } from "./button";

/**
 * ปุ่ม "ลองใหม่" ที่ดึงข้อมูลของหน้าใหม่จากเซิร์ฟเวอร์โดยไม่รีเฟรชทั้งหน้า
 * router.refresh() โหลดเฉพาะส่วน Server Component ซ้ำ — state ฝั่ง client (ฟอร์มที่กรอกค้าง, ธีม) ไม่หาย
 */
export function RetryButton({ label = "ลองใหม่" }: { label?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      aria-busy={pending}
      onClick={() => startTransition(() => router.refresh())}
      className={buttonClass({ variant: "secondary", size: "sm" })}
    >
      {pending && <Spinner />}
      {pending ? "กำลังลองใหม่..." : label}
    </button>
  );
}
