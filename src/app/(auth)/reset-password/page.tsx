import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { redirect } from "next/navigation";

import { Skeleton } from "@/components/ui/skeleton";
import { getUser } from "@/lib/auth";

import { AuthCard } from "../auth-ui";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = {
  title: "ตั้งรหัสผ่านใหม่",
  description: "ตั้งรหัสผ่านใหม่สำหรับบัญชีของคุณ",
};

/**
 * เข้าได้โดยไม่ต้อง login (proxy ปล่อยผ่าน) แต่ฟอร์มใช้ได้เฉพาะเมื่อมี session
 * จากลิงก์ในอีเมล (/auth/confirm ยืนยัน token เป็น session แล้วพามาที่นี่) — ตรวจ JWT ฝั่ง server
 */
async function ResetContent() {
  const user = await getUser();
  // ไม่มี session จากลิงก์ (เข้าตรงๆ / ลิงก์หมดอายุ) → ไปขอลิงก์ใหม่ พร้อมข้อความอธิบาย
  if (!user) redirect("/forgot-password?error=link_expired");
  return (
    <>
      {user.email && (
        <p className="mb-4 text-sm text-ink-soft">
          บัญชี: <span className="font-medium text-ink">{user.email}</span>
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
        <Link href="/login" className="font-medium text-brand-700 hover:underline">
          กลับไปหน้าเข้าสู่ระบบ
        </Link>
      }
    >
      <Suspense fallback={<Skeleton className="h-48" />}>
        <ResetContent />
      </Suspense>
    </AuthCard>
  );
}
