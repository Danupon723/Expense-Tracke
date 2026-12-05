"use client";

import { useActionState, useCallback, useEffect, useState } from "react";

import { parseUntil, remainingSeconds, RESEND_COOLDOWN_SECONDS } from "@/lib/cooldown";

import { forgotPassword } from "../actions";
import type { AuthFormState } from "../auth-types";
import { Field, FormAlert, SubmitButton } from "../auth-ui";

const STORAGE_KEY = "expense-tracker:forgot-password-until";

/**
 * นับถอยหลังก่อนส่งซ้ำ — เก็บเวลาสิ้นสุดใน sessionStorage (รีเฟรชหน้าแล้วยังนับต่อ ไม่ใช่วิธีกันการโจมตี:
 * ตัวกันจริงคือ rate limit ของ Supabase ฝั่ง server) ไม่เก็บอีเมลหรือข้อมูลส่วนตัว
 */
function useResendCooldown() {
  const [remaining, setRemaining] = useState(0);

  const tick = useCallback(() => {
    let until: number | null = null;
    try {
      until = parseUntil(sessionStorage.getItem(STORAGE_KEY));
    } catch {
      /* ปิด storage — นับเฉพาะในหน้านี้ */
    }
    setRemaining(remainingSeconds(until, Date.now()));
  }, []);

  useEffect(() => {
    const first = setTimeout(tick, 0); // อ่านค่าที่ค้างจากหน้าก่อนหน้า (หลัง hydrate เพื่อไม่ให้ HTML ไม่ตรงกัน)
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [tick]);

  const start = useCallback(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, String(Date.now() + RESEND_COOLDOWN_SECONDS * 1000));
    } catch {
      /* ไม่เป็นไร */
    }
    setRemaining(RESEND_COOLDOWN_SECONDS);
  }, []);

  return { remaining, start };
}

export function ForgotPasswordForm({ notice }: { notice?: string }) {
  const { remaining, start } = useResendCooldown();
  // เริ่มนับถอยหลังเมื่อส่งสำเร็จ (ข้อความผลลัพธ์เหมือนกันเสมอไม่ว่าอีเมลมีในระบบหรือไม่)
  const [state, action, pending] = useActionState<AuthFormState, FormData>(async (prev, formData) => {
    const result = await forgotPassword(prev, formData);
    if (result.success) start();
    return result;
  }, {});

  const waiting = remaining > 0;

  return (
    <form action={action} noValidate className="space-y-4">
      {notice && !state.success && <FormAlert kind="error">{notice}</FormAlert>}
      {state.success && <FormAlert kind="success">{state.success}</FormAlert>}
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
      <SubmitButton pending={pending} pendingText="กำลังส่ง..." disabled={waiting}>
        {waiting ? `ส่งอีกครั้งได้ใน ${remaining} วินาที` : state.success ? "ส่งลิงก์อีกครั้ง" : "ส่งลิงก์ตั้งรหัสผ่านใหม่"}
      </SubmitButton>
      {/* ประกาศการนับถอยหลังให้ screen reader เฉพาะตอนเริ่ม/จบ (ไม่อ่านทุกวินาที) */}
      <p role="status" aria-live="polite" className="sr-only">
        {waiting && remaining === RESEND_COOLDOWN_SECONDS ? `ส่งแล้ว ส่งอีกครั้งได้ใน ${RESEND_COOLDOWN_SECONDS} วินาที` : ""}
        {!waiting && state.success ? "ส่งลิงก์อีกครั้งได้แล้ว" : ""}
      </p>
    </form>
  );
}
