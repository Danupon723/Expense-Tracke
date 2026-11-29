import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "../auth-ui";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = {
  title: "สมัครสมาชิก",
  description: "สมัครสมาชิกฟรี เริ่มบันทึกรายรับรายจ่ายพร้อมกราฟสรุป",
};

export default function SignupPage() {
  return (
    <AuthCard
      title="สมัครสมาชิก"
      subtitle="เริ่มบันทึกรายรับรายจ่ายได้ฟรี"
      footer={
        <>
          มีบัญชีอยู่แล้ว?{" "}
          <Link href="/login" className="font-medium text-emerald-700 hover:underline">
            เข้าสู่ระบบ
          </Link>
        </>
      }
    >
      <SignupForm />
    </AuthCard>
  );
}
