"use client";

import { useActionState } from "react";

import { Field, FormAlert, SubmitButton } from "@/app/(auth)/auth-ui";
import { MIN_PASSWORD_LENGTH } from "@/lib/validation/account";

import type { AccountFormState } from "./account-types";
import { changeEmail, changePassword, deleteAccount } from "./actions";

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState<AccountFormState, FormData>(changePassword, {});
  const fe = state.fieldErrors ?? {};

  return (
    // key: ล้างช่องรหัสผ่านทั้งหมดหลังเปลี่ยนสำเร็จ
    <form key={state.success ?? "form"} action={action} noValidate className="space-y-4">
      {state.error && <FormAlert kind="error">{state.error}</FormAlert>}
      {state.success && <FormAlert kind="success">{state.success}</FormAlert>}
      <Field
        id="currentPassword"
        label="รหัสผ่านปัจจุบัน"
        type="password"
        autoComplete="current-password"
        required
        error={fe.currentPassword}
      />
      <div>
        <Field
          id="newPassword"
          label="รหัสผ่านใหม่"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          required
          error={fe.newPassword}
        />
        {!fe.newPassword && (
          <p className="mt-1 text-xs text-zinc-500">อย่างน้อย {MIN_PASSWORD_LENGTH} ตัวอักษร และมีทั้งตัวอักษรกับตัวเลข</p>
        )}
      </div>
      <Field
        id="confirmPassword"
        label="ยืนยันรหัสผ่านใหม่"
        type="password"
        autoComplete="new-password"
        required
        error={fe.confirmPassword}
      />
      <SubmitButton pending={pending} pendingText="กำลังบันทึก...">
        เปลี่ยนรหัสผ่าน
      </SubmitButton>
    </form>
  );
}

export function ChangeEmailForm({ currentEmail }: { currentEmail: string | null }) {
  const [state, action, pending] = useActionState<AccountFormState, FormData>(changeEmail, {});

  if (state.success) return <FormAlert kind="success">{state.success}</FormAlert>;

  return (
    <form action={action} noValidate className="space-y-4">
      {state.error && <FormAlert kind="error">{state.error}</FormAlert>}
      <Field
        id="email"
        label="อีเมลใหม่"
        type="email"
        autoComplete="email"
        placeholder={currentEmail ?? "you@example.com"}
        required
        error={state.fieldErrors?.email}
      />
      <p className="text-sm text-zinc-600">
        ⓘ อีเมลจะ<strong className="font-medium text-zinc-900">ยังไม่เปลี่ยนทันที</strong> — ระบบจะส่งลิงก์ยืนยันไปทางอีเมล
        ต้องกดลิงก์ก่อน ระหว่างนี้ใช้อีเมลเดิมเข้าสู่ระบบได้ตามปกติ
      </p>
      <SubmitButton pending={pending} pendingText="กำลังส่งลิงก์...">
        ส่งลิงก์ยืนยันอีเมลใหม่
      </SubmitButton>
    </form>
  );
}

export function DeleteAccountForm({ email }: { email: string | null }) {
  const [state, action, pending] = useActionState<AccountFormState, FormData>(deleteAccount, {});
  const fe = state.fieldErrors ?? {};

  return (
    <form action={action} noValidate className="space-y-4">
      {state.error && <FormAlert kind="error">{state.error}</FormAlert>}
      <Field
        id="confirmEmail"
        label={`พิมพ์อีเมลของคุณ (${email ?? ""}) เพื่อยืนยัน`}
        type="email"
        autoComplete="off"
        spellCheck={false}
        required
        error={fe.confirmEmail}
      />
      <Field
        id="deletePassword"
        name="password"
        label="รหัสผ่าน"
        type="password"
        autoComplete="current-password"
        required
        error={fe.password}
      />
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-danger-600 px-4 py-2.5 font-medium text-white transition hover:bg-danger-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "กำลังลบบัญชี..." : "ลบบัญชีและข้อมูลทั้งหมดถาวร"}
      </button>
    </form>
  );
}
