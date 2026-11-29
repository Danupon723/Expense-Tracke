import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthCard } from "../auth-ui";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "เข้าสู่ระบบ",
  description: "เข้าสู่ระบบเพื่อบันทึกรายรับรายจ่ายและดูสรุปของคุณ",
};

const ERRORS: Record<string, string> = {
  confirm_failed:
    "ลิงก์ยืนยันอีเมลไม่ถูกต้องหรือหมดอายุแล้ว กรุณาสมัครใหม่หรือเข้าสู่ระบบอีกครั้ง",
};

const NOTICES: Record<string, string> = {
  "account-deleted": "ลบบัญชีและข้อมูลทั้งหมดเรียบร้อยแล้ว ขอบคุณที่ใช้งาน",
};

// อ่าน searchParams (ข้อมูล runtime) จึงต้องอยู่ใน <Suspense> เพราะเปิด Cache Components
async function LoginFormWithParams({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const error = typeof params.error === "string" ? ERRORS[params.error] : undefined;
  const success = typeof params.notice === "string" ? NOTICES[params.notice] : undefined;
  return <LoginForm next={next} notice={error} success={success} />;
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <AuthCard
      title="เข้าสู่ระบบ"
      subtitle="บันทึกรายรับรายจ่ายของคุณต่อ"
      footer={
        <>
          ยังไม่มีบัญชี?{" "}
          <Link href="/signup" className="font-medium text-emerald-700 hover:underline">
            สมัครสมาชิก
          </Link>
        </>
      }
    >
      <Suspense fallback={<LoginForm />}>
        <LoginFormWithParams {...props} />
      </Suspense>
    </AuthCard>
  );
}
