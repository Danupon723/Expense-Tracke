"use client";

import Link from "next/link";
import { useActionState } from "react";

import { login } from "../actions";
import type { AuthFormState } from "../auth-types";
import { Field, FormAlert, SubmitButton } from "../auth-ui";

export function LoginForm({ next, notice, success }: { next?: string; notice?: string; success?: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(login, {});

  return (
    <form action={action} noValidate className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      {success && !state.error && <FormAlert kind="success">{success}</FormAlert>}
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
      <div>
        <Field
          id="password"
          label="รหัสผ่าน"
          type="password"
          autoComplete="current-password"
          required
          error={state.fieldErrors?.password}
        />
        <p className="mt-1 text-right text-sm">
          <Link href="/forgot-password" className="font-medium text-emerald-700 hover:underline">
            ลืมรหัสผ่าน?
          </Link>
        </p>
      </div>

      <SubmitButton pending={pending} pendingText="กำลังเข้าสู่ระบบ...">
        เข้าสู่ระบบ
      </SubmitButton>
    </form>
  );
}
