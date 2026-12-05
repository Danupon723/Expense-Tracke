import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { scopedThemeCss } from "../scoped-tokens";
import { PagesPreview } from "./pages-preview";

export const metadata: Metadata = { title: "Preview หน้าต่างๆ (dev)", robots: { index: false, follow: false } };

/**
 * ตัวอย่างหน้าหลักด้วยข้อมูลจำลอง (ไม่ต้อง login ไม่เรียก Supabase) — เฉพาะ `next dev`
 * ใช้ตรวจ layout/สี ของ shell, แดชบอร์ด, รายการ, งบประมาณ, รายการประจำ ทั้งสองธีม
 * ตัวเลือก ?theme=light|dark ใช้ตรึงธีมของส่วนเนื้อหา (ไว้เทียบ/จับภาพ)
 */
export default function PreviewPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (process.env.NODE_ENV === "production") notFound();
  // searchParams เป็นข้อมูล runtime → ต้องอยู่ใน <Suspense> (เปิด Cache Components)
  return (
    <Suspense>
      <PreviewContent {...props} />
    </Suspense>
  );
}

async function PreviewContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const theme = params.theme === "dark" ? "dark" : params.theme === "light" ? "light" : null;
  return (
    <>
      <style>{scopedThemeCss()}</style>
      <PagesPreview theme={theme} />
    </>
  );
}
