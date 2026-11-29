import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthCard } from "../auth-ui";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = {
  title: "ลืมรหัสผ่าน",
  description: "ขอลิงก์ตั้งรหัสผ่านใหม่ทางอีเมล",
};

const NOTICES: Record<string, string> = {
  link_expired: "ลิงก์ตั้งรหัสผ่านหมดอายุหรือถูกใช้ไปแล้ว กรุณาขอลิงก์ใหม่",
};

async function FormWithNotice({ searchParams }: PageProps<"/forgot-password">) {
  const params = await searchParams;
  const notice = typeof params.error === "string" ? NOTICES[params.error] : undefined;
  return <ForgotPasswordForm notice={notice} />;
}

export default function ForgotPasswordPage(props: PageProps<"/forgot-password">) {
  return (
    <AuthCard
      title="ลืมรหัสผ่าน"
      subtitle="กรอกอีเมลที่ใช้สมัคร เราจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ไปให้"
      footer={
        <>
          นึกออกแล้ว?{" "}
          <Link href="/login" className="font-medium text-emerald-700 hover:underline">
            กลับไปเข้าสู่ระบบ
          </Link>
        </>
      }
    >
      <Suspense fallback={<ForgotPasswordForm />}>
        <FormWithNotice {...props} />
      </Suspense>
    </AuthCard>
  );
}
