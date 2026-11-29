@AGENTS.md

# Expense Tracker

เว็บบันทึกรายรับรายจ่าย พร้อมกราฟสรุป — UI ภาษาไทย, สกุลเงินบาท (THB)

## Stack

- **Next.js 16** (App Router, `src/` directory) + **React 19** + **TypeScript**
- **Tailwind CSS v4** (config ผ่าน `src/app/globals.css`, ไม่มี `tailwind.config`)
- **Supabase** — `@supabase/supabase-js` + `@supabase/ssr` (auth/session ผ่าน cookies)
- **Recharts** — กราฟสรุป (ต้องใช้ใน Client Component: `"use client"`)
- ESLint (`eslint.config.mjs`)

## คำสั่ง

```bash
npm run dev     # dev server ที่ http://localhost:3000
npm run build   # production build (ต้องผ่านก่อน commit)
npm run lint    # ESLint
npm test        # Vitest (unit test: *.test.ts ข้างไฟล์ที่ทดสอบ)
```

- Validation ใช้ **zod** (`src/lib/validation/`) ตรวจฝั่ง server ใน Server Actions เสมอ
- จัดรูปแบบเงิน/วันที่ด้วย `formatTHB()` / `formatThaiDate()` จาก `@/lib/format` เท่านั้น
- กราฟ: รวมยอดฝั่ง server ด้วยฟังก์ชันใน `@/lib/dashboard` (รวมเป็นสตางค์) แล้วส่งเฉพาะผลสรุปให้ Recharts
  ใช้สีจาก `@/lib/chart-colors` เท่านั้น (ลำดับผ่านการตรวจ CVD แล้ว ห้ามสลับ/สุ่มสี) และต้องมีตารางตัวเลขคู่กราฟเสมอ
- ธีมมืด: `globals.css` เปลี่ยนค่า token สี (`--color-*`) ใต้ `@variant dark` — class เดิมเปลี่ยนตามธีมเอง
  ถ้าใช้ class สีใหม่ที่ยังไม่มีในรายการ ต้องเพิ่มค่าธีมมืดที่นั่น และตรวจ contrast ≥ 4.5:1 (ข้อความ) / ≥ 3:1 (UI) ทั้งสองธีม
  สีใน Recharts ต้องเลือกตามธีม (`CHART_CHROME`, `categoryColor(slot, theme)`) เพราะใช้ค่าสีจริง ไม่ใช่ class

## โครงสร้างโฟลเดอร์

```
src/
  proxy.ts        # (เดิมชื่อ middleware) refresh session + redirect คนที่ยังไม่ login ไป /login
  app/
    layout.tsx    # <html lang="th">, ฟอนต์ Noto Sans Thai, metadata หลัก, skip link
    page.tsx      # redirect ไป /dashboard
    error.tsx / not-found.tsx  # หน้า error / 404 ภาษาไทย
    (app)/        # หน้าที่ต้อง login — layout.tsx ใส่ navbar + <main id="main"> ให้ทุกหน้า
      dashboard/    # การ์ดสรุป + กราฟ (หน้าแรกหลัง login)
      transactions/ # เพิ่ม/แก้ไข/ลบรายการ + Server Actions
    (auth)/       # /login, /signup + Server Actions (login, signup, logout)
    auth/confirm/ # route รับลิงก์ยืนยันอีเมล
  components/     # UI ที่ใช้ซ้ำ: app-header, nav-links, logout-button, modal
  lib/
    auth.ts       # getUser() / requireUser() — ตรวจสิทธิ์ฝั่ง server
    supabase/     # client.ts (browser), server.ts (server), proxy.ts (ใช้ใน src/proxy.ts)
    dashboard.ts, format.ts, chart-colors.ts, validation/
  types/          # TypeScript types (Category, Transaction)
supabase/migrations/  # SQL schema + RLS (รันใน Supabase SQL Editor)
public/           # static assets
.env.example      # ตัวอย่าง env vars (ไม่มีค่าจริง)
```

## Auth

- ตรวจสิทธิ์ฝั่ง server ด้วย `requireUser()` / `getUser()` จาก `@/lib/auth` เสมอ ซึ่งใช้ `supabase.auth.getClaims()` (verify JWT)
  **ห้ามใช้ `getSession()` ตัดสินสิทธิ์ฝั่ง server** — มันแค่อ่าน cookie ไม่ได้ verify
- `proxy.ts` เป็นแค่ optimistic redirect — ทุกหน้า/Server Action ที่แตะข้อมูลต้องเรียก `requireUser()` ซ้ำ
- เปิด Cache Components อยู่: component ที่อ่าน cookies/searchParams ต้องอยู่ใน `<Suspense>`

## Environment variables

คัดลอก `.env.example` เป็น `.env.local` แล้วใส่ค่า:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

## กฎ

1. **ห้ามใส่ secret ใน client** — โค้ดฝั่ง browser ใช้ได้เฉพาะตัวแปร `NEXT_PUBLIC_*` (URL + publishable key) เท่านั้น
   ห้ามใช้ `service_role` / secret key ใน Client Component หรือตัวแปรที่ขึ้นต้นด้วย `NEXT_PUBLIC_`
   ความปลอดภัยของข้อมูลต้องพึ่ง Row Level Security (RLS) ใน Supabase
2. **ห้าม commit `.env.local`** (หรือไฟล์ `.env*` อื่นใดนอกจาก `.env.example`) — `.gitignore` กันไว้แล้ว อย่าแก้ให้หลุด
3. **ใช้ภาษาไทยใน UI** — ข้อความทุกอย่างที่ผู้ใช้เห็นเป็นภาษาไทย (`<html lang="th">`)
   แสดงเงินเป็นบาทด้วย `Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" })`
