"use client";

import { useActionState } from "react";

import { forgotPassword } from "../actions";
import type { AuthFormState } from "../auth-types";
import { Field, FormAlert, SubmitButton } from "../auth-ui";

export function ForgotPasswordForm({ notice }: { notice?: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(forgotPassword, {});

  if (state.success) {
    return <FormAlert kind="success">{state.success}</FormAlert>;
  }

  return (
    <form action={action} noValidate className="space-y-4">
      {notice && <FormAlert kind="error">{notice}</FormAlert>}
      <Field
        id="email"
        label="อีเมลที่ใช้สมัคร"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        required
        defaultValue={state.email}
        error={state.fieldErrors?.email}
      />
      <SubmitButton pending={pending} pendingText="กำลังส่ง...">
        ส่งลิงก์ตั้งรหัสผ่านใหม่
      </SubmitButton>
    </form>
  );
}
