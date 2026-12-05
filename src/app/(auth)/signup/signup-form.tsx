"use client";

import { useActionState } from "react";

import { signup } from "../actions";
import { MIN_PASSWORD_LENGTH, type AuthFormState } from "../auth-types";
import { Field, FormAlert, SubmitButton } from "../auth-ui";

export function SignupForm() {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(signup, {});

  if (state.success) {
    return <FormAlert kind="success">{state.success}</FormAlert>;
  }

  return (
    <form action={action} noValidate className="space-y-4">
      {state.error && <FormAlert kind="error">{state.error}</FormAlert>}

      <Field
        id="email"
        label="อีเมล"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        required
        defaultValue={state.email}
        error={state.fieldErrors?.email}
      />
      <div>
        <Field
          id="password"
          label="รหัสผ่าน"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          required
          error={state.fieldErrors?.password}
        />
        {!state.fieldErrors?.password && (
          <p className="mt-1 text-xs text-ink-faint">อย่างน้อย {MIN_PASSWORD_LENGTH} ตัวอักษร</p>
        )}
      </div>
      <Field
        id="confirmPassword"
        label="ยืนยันรหัสผ่าน"
        type="password"
        autoComplete="new-password"
        required
        error={state.fieldErrors?.confirmPassword}
      />

      <SubmitButton pending={pending} pendingText="กำลังสมัคร...">
        สมัครสมาชิก
      </SubmitButton>
    </form>
  );
}
