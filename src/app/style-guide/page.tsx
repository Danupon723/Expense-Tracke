import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ThemeToggle } from "@/components/theme-toggle";

import { scopedThemeCss } from "./scoped-tokens";
import { Showcase } from "./showcase";

export const metadata: Metadata = { title: "Style guide (dev)", robots: { index: false, follow: false } };

/**
 * หน้าตรวจระบบดีไซน์ — เปิดได้เฉพาะตอน `next dev` (production = 404)
 * แสดงคอมโพเนนต์ธีมสว่าง/มืดเทียบกัน (ครอบด้วย class "light sg-light" / "dark sg-dark" — ค่า token ของแต่ละธีมสร้างจาก globals.css ใน scoped-tokens.ts)
 * ใน src/lib/supabase/proxy.ts เปิดให้เข้าได้โดยไม่ login เฉพาะ development เช่นกัน
 */
export default function StyleGuidePage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main id="main" className="min-h-screen bg-canvas text-ink">
      <style>{scopedThemeCss()}</style>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[88rem] flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-xl font-semibold">Style guide</h1>
            <p className="text-sm text-ink-soft">ระบบดีไซน์ Expense Tracker — เฉพาะ development · สีทั้งหมดเป็น token ใน globals.css</p>
          </div>
          <ThemeToggle />
        </div>
      </header>
      <div className="mx-auto grid max-w-[88rem] gap-6 px-4 py-6 xl:grid-cols-2">
        <section aria-label="ธีมสว่าง" className="light sg-light rounded-2xl border border-line bg-canvas p-4 text-ink sm:p-6">
          <h2 className="mb-4 text-sm font-medium text-ink-soft">ธีมสว่าง</h2>
          <Showcase />
        </section>
        <section aria-label="ธีมมืด" className="dark sg-dark rounded-2xl border border-line bg-canvas p-4 text-ink sm:p-6">
          <h2 className="mb-4 text-sm font-medium text-ink-soft">ธีมมืด</h2>
          <Showcase />
        </section>
      </div>
    </main>
  );
}
