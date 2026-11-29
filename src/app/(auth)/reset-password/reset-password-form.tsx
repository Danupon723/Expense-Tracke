"use client";

import { useActionState } from "react";

import { MIN_PASSWORD_LENGTH } from "@/lib/validation/account";

import { resetPassword } from "../actions";
import type { AuthFormState } from "../auth-types";
import { Field, FormAlert, SubmitButton } from "../auth-ui";

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(resetPassword, {});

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
          <p className="mt-1 text-xs text-zinc-500">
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
