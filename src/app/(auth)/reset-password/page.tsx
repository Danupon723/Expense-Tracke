import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { getUser } from "@/lib/auth";

import { AuthCard, FormAlert } from "../auth-ui";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = {
  title: "ตั้งรหัสผ่านใหม่",
  description: "ตั้งรหัสผ่านใหม่สำหรับบัญชีของคุณ",
};

/**
 * เข้าได้โดยไม่ต้อง login (proxy ปล่อยผ่าน) แต่ฟอร์มใช้ได้เฉพาะเมื่อมี session
 * จากลิงก์ในอีเมล (/auth/confirm แลก code เป็น session แล้วพามาที่นี่) — ตรวจ JWT ฝั่ง server
 */
async function ResetContent() {
  const user = await getUser();
  if (!user) {
    return (
      <div className="space-y-4">
        <FormAlert kind="error">ลิงก์ตั้งรหัสผ่านหมดอายุหรือใช้ไปแล้ว กรุณาขอลิงก์ใหม่</FormAlert>
        <Link
          href="/forgot-password"
          className="block w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-center font-medium text-white transition hover:bg-emerald-800"
        >
          ขอลิงก์ใหม่
        </Link>
      </div>
    );
  }
  return (
    <>
      {user.email && (
        <p className="mb-4 text-sm text-zinc-600">
          บัญชี: <span className="font-medium text-zinc-900">{user.email}</span>
        </p>
      )}
      <ResetPasswordForm />
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthCard
      title="ตั้งรหัสผ่านใหม่"
      subtitle="ตั้งรหัสผ่านใหม่แล้วใช้รหัสนี้เข้าสู่ระบบครั้งต่อไป"
      footer={
        <Link href="/login" className="font-medium text-emerald-700 hover:underline">
          กลับไปหน้าเข้าสู่ระบบ
        </Link>
      }
    >
      <Suspense fallback={<div className="h-48 animate-pulse rounded-lg bg-zinc-100" aria-label="กำลังโหลด" />}>
        <ResetContent />
      </Suspense>
    </AuthCard>
  );
}
