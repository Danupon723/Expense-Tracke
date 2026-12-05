"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/app/(auth)/auth-ui";
import type { RecoveryLink } from "@/lib/confirm-link";

import { confirmRecovery } from "./actions";

/** ปุ่มเดียว: ค่าที่ต้องใช้ยืนยันซ่อนอยู่ในฟอร์ม และถูกส่งเมื่อกดเท่านั้น */
export function ConfirmForm({ link }: { link: RecoveryLink }) {
  const [, action, pending] = useActionState(async (_: null, formData: FormData) => {
    await confirmRecovery(formData);
    return null;
  }, null);

  return (
    <form action={action} className="space-y-4">
      {link.kind === "token" ? (
        <>
          <input type="hidden" name="token_hash" value={link.tokenHash} />
          <input type="hidden" name="type" value="recovery" />
        </>
      ) : (
        <input type="hidden" name="code" value={link.code} />
      )}
      <input type="hidden" name="next" value={link.next} />
      <p className="text-sm text-ink-soft">กดปุ่มด้านล่างเพื่อยืนยันว่าเป็นคุณที่ขอตั้งรหัสผ่านใหม่ ลิงก์นี้ใช้ได้ครั้งเดียว</p>
      <SubmitButton pending={pending} pendingText="กำลังตรวจสอบลิงก์...">
        ดำเนินการตั้งรหัสผ่านใหม่
      </SubmitButton>
    </form>
  );
}
