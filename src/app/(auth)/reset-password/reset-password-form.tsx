"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";

import { buttonClass } from "@/components/ui/button";
import { MIN_PASSWORD_LENGTH } from "@/lib/validation/account";

import { resetPassword } from "../actions";
import type { AuthFormState } from "../auth-types";
import { Field, FormAlert, SubmitButton } from "../auth-ui";

/** เวลาที่ให้อ่านข้อความสำเร็จก่อนพาไปแดชบอร์ด */
const REDIRECT_DELAY_MS = 2000;

export function ResetPasswordForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState<AuthFormState, FormData>(resetPassword, {});

  useEffect(() => {
    if (!state.success) return;
    const t = setTimeout(() => router.replace("/dashboard"), REDIRECT_DELAY_MS);
    return () => clearTimeout(t);
  }, [state.success, router]);

  if (state.success) {
    return (
      <div className="space-y-4">
        <FormAlert kind="success">{state.success}</FormAlert>
        <Link href="/dashboard" className={buttonClass({ fullWidth: true })}>
          ไปหน้าแดชบอร์ดเลย
        </Link>
      </div>
    );
  }

  return (
    <form action={action} noValidate className="space-y-4">
      {state.error && <FormAlert kind="error">{state.error}</FormAlert>}
      <div>
        <Field
          id="password"
          label="รหัสผ่านใหม่"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          required
          error={state.fieldErrors?.password}
        />
        {!state.fieldErrors?.password && (
          <p className="mt-1 text-xs text-ink-soft">
            อย่างน้อย {MIN_PASSWORD_LENGTH} ตัวอักษร และมีทั้งตัวอักษรกับตัวเลข
          </p>
        )}
      </div>
      <Field
        id="confirmPassword"
        label="ยืนยันรหัสผ่านใหม่"
        type="password"
        autoComplete="new-password"
        required
        error={state.fieldErrors?.confirmPassword}
      />
      <SubmitButton pending={pending} pendingText="กำลังบันทึก...">
        ตั้งรหัสผ่านใหม่
      </SubmitButton>
    </form>
  );
}
