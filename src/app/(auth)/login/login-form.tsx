"use client";

import { useActionState } from "react";

import { login } from "../actions";
import type { AuthFormState } from "../auth-types";
import { Field, FormAlert, SubmitButton } from "../auth-ui";

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(login, {});

  return (
    <form action={action} noValidate className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      {notice && !state.error && <FormAlert kind="error">{notice}</FormAlert>}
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
      <Field
        id="password"
        label="รหัสผ่าน"
        type="password"
        autoComplete="current-password"
        required
        error={state.fieldErrors?.password}
      />

      <SubmitButton pending={pending} pendingText="กำลังเข้าสู่ระบบ...">
        เข้าสู่ระบบ
      </SubmitButton>
    </form>
  );
}
