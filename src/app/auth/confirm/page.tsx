import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AuthCard } from "@/app/(auth)/auth-ui";
import { Skeleton } from "@/components/ui/skeleton";
import { parseRecoveryLink } from "@/lib/confirm-link";

import { ConfirmForm } from "./confirm-form";

export const metadata: Metadata = {
  title: "ยืนยันการตั้งรหัสผ่านใหม่",
  // URL มี token: ไม่ให้ index และไม่ส่ง Referer ไปเว็บอื่น
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/**
 * ห้ามยืนยัน token ตอนโหลดหน้านี้ — แค่อ่านพารามิเตอร์แล้วแสดงปุ่ม
 * (การยืนยันจริงอยู่ใน Server Action `confirmRecovery` ที่ทำงานเมื่อกดปุ่ม)
 */
async function ConfirmContent({ searchParams }: PageProps<"/auth/confirm">) {
  const link = parseRecoveryLink(await searchParams);
  if (!link) redirect("/forgot-password?error=link_expired");
  return <ConfirmForm link={link} />;
}

export default function AuthConfirmPage(props: PageProps<"/auth/confirm">) {
  return (
    <AuthCard
      title="ตั้งรหัสผ่านใหม่"
      subtitle="ยืนยันลิงก์จากอีเมลของคุณเพื่อไปตั้งรหัสผ่านใหม่"
      footer={
        <Link href="/login" className="font-medium text-brand-700 hover:underline">
          กลับไปหน้าเข้าสู่ระบบ
        </Link>
      }
    >
      <Suspense fallback={<Skeleton className="h-32" />}>
        <ConfirmContent {...props} />
      </Suspense>
    </AuthCard>
  );
}
