"use client";

import Link from "next/link";
import { useEffect } from "react";

import { StatusPage } from "@/components/status-page";
import { buttonClass } from "@/components/ui/button";
import { ErrorIcon } from "@/components/ui/icons";

/** เอา digest (แฮชที่ Next สร้างให้) ออกจาก error ที่ไม่รู้ชนิด — ไม่แตะ message/stack */
export function errorDigest(error: unknown): string | null {
  if (typeof error === "object" && error !== null && "digest" in error) {
    const d = (error as { digest?: unknown }).digest;
    return typeof d === "string" && /^[\w-]{1,64}$/.test(d) ? d : null;
  }
  return null;
}

/**
 * หน้า error ทั่วไป — ไม่แสดง message / stack ของ error ให้ผู้ใช้เห็นเด็ดขาด (อาจมีรายละเอียดภายใน)
 * แสดงเฉพาะรหัสอ้างอิง (digest) ไว้เทียบกับ log ฝั่งเซิร์ฟเวอร์ ซึ่ง Next บันทึกรายละเอียดเองอยู่แล้ว
 * ฝั่ง browser log เฉพาะ digest (ไม่ log ตัว error ที่อาจมีข้อมูลส่วนตัว)
 */
export function ErrorView({ error, retry, homeHref = "/" }: { error: unknown; retry: () => void; homeHref?: string }) {
  const digest = errorDigest(error);

  useEffect(() => {
    console.error("[ui-error]", digest ?? "no-digest");
  }, [digest]);

  return (
    <StatusPage
      icon={<ErrorIcon className="size-7" />}
      title="เกิดข้อผิดพลาดบางอย่าง"
      note={digest ? <>รหัสอ้างอิง: <span className="money">{digest}</span></> : undefined}
      actions={
        <>
          <button type="button" onClick={() => retry()} className={buttonClass()}>
            ลองอีกครั้ง
          </button>
          <Link href={homeHref} className={buttonClass({ variant: "secondary" })}>
            กลับหน้าแรก
          </Link>
        </>
      }
    >
      เกิดข้อผิดพลาดชั่วคราวฝั่งระบบ ข้อมูลของคุณยังอยู่ครบและปลอดภัย ลองอีกครั้ง
      หากยังไม่ได้ ให้กลับไปที่หน้าแรกก่อน
    </StatusPage>
  );
}
