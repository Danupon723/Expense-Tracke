import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

import { FormAlert } from "@/app/(auth)/auth-ui";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DownloadIcon, WarningIcon } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";

import { ChangeEmailForm, ChangePasswordForm, DeleteAccountForm } from "./account-forms";

export const metadata: Metadata = {
  title: "บัญชีของฉัน",
  description: "จัดการอีเมล รหัสผ่าน ส่งออกข้อมูล และลบบัญชี",
};

const NOTICES: Record<string, string> = {
  "password-reset": "ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว อุปกรณ์อื่นที่เคยเข้าสู่ระบบไว้จะถูกออกจากระบบ",
};

export default function AccountPage(props: PageProps<"/account">) {
  return (
    <>
      <PageHeader title="บัญชีของฉัน" description="จัดการอีเมล รหัสผ่าน ข้อมูลของคุณ และการลบบัญชี" />
      <Suspense fallback={<AccountSkeleton />}>
        <AccountContent {...props} />
      </Suspense>
    </>
  );
}

function Section({ id, title, description, children }: { id: string; title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <Card as="section" aria-labelledby={id} className="sm:p-6">
      <h2 id={id} className="text-lg font-semibold text-ink">
        {title}
      </h2>
      {description && <div className="mt-1 text-sm text-ink-soft">{description}</div>}
      <div className="mt-4">{children}</div>
    </Card>
  );
}

async function AccountContent({ searchParams }: PageProps<"/account">) {
  const user = await requireUser(); // verify JWT ฝั่ง server
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? NOTICES[params.notice] : undefined;

  return (
    <div className="grid max-w-3xl gap-6">
      {notice && <FormAlert kind="success">{notice}</FormAlert>}

      <Section id="profile-heading" title="ข้อมูลบัญชี">
        <dl className="text-sm">
          <dt className="text-zinc-500">อีเมล</dt>
          <dd className="mt-0.5 break-all font-medium text-zinc-900">{user.email ?? "—"}</dd>
        </dl>
      </Section>

      <Section id="password-heading" title="เปลี่ยนรหัสผ่าน" description="กรอกรหัสผ่านปัจจุบันเพื่อยืนยันว่าเป็นคุณ">
        <ChangePasswordForm />
      </Section>

      <Section id="email-heading" title="เปลี่ยนอีเมล">
        <ChangeEmailForm currentEmail={user.email} />
      </Section>

      <Section
        id="export-heading"
        title="ส่งออกข้อมูลทั้งหมด"
        description="ดาวน์โหลดไฟล์ JSON ที่มีรายการรับจ่าย หมวดหมู่ งบประมาณ และรายการประจำทั้งหมดของคุณ"
      >
        {/* ลิงก์ GET ธรรมดา — browser ดาวน์โหลดไฟล์จาก Content-Disposition */}
        <a href="/api/account/export" download className={buttonClass({ variant: "secondary" })}>
          <DownloadIcon className="size-4" />
          ดาวน์โหลดข้อมูล (JSON)
        </a>
      </Section>

      {/* โซนอันตราย: แยกชัดเจนด้วยกรอบแดง + หัวข้อ + คำอธิบาย (ไม่ใช้สีอย่างเดียว) */}
      <section aria-labelledby="danger-heading" className="rounded-2xl border-2 border-danger-200 bg-danger-50 p-5 sm:p-6">
        <h2 id="danger-heading" className="flex items-center gap-2 font-semibold text-danger-700">
          <WarningIcon className="size-5" /> โซนอันตราย: ลบบัญชี
        </h2>
        <div className="mt-2 space-y-2 text-sm text-zinc-700">
          <p>
            การลบบัญชีจะ<strong className="font-semibold text-zinc-900">ลบข้อมูลทั้งหมดถาวร</strong> ได้แก่ รายการรับจ่าย หมวดหมู่
            งบประมาณ รายการประจำ และบัญชีผู้ใช้ — <strong className="font-semibold text-zinc-900">กู้คืนไม่ได้</strong>
          </p>
          <p>
            แนะนำให้{" "}
            <a href="/api/account/export" download className="font-medium text-brand-700 underline">
              ดาวน์โหลดข้อมูลเก็บไว้ก่อน
            </a>
          </p>
        </div>
        <div className="mt-4 rounded-xl border border-danger-200 bg-surface p-4">
          <DeleteAccountForm email={user.email} />
        </div>
      </section>
    </div>
  );
}

function AccountSkeleton() {
  return (
    <SkeletonRegion label="กำลังโหลดบัญชี">
      <div className="grid max-w-3xl gap-6">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-40 rounded-2xl" />
        ))}
      </div>
    </SkeletonRegion>
  );
}
