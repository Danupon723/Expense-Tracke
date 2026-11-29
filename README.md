# Expense Tracker — บันทึกรายรับรายจ่าย

เว็บแอปบันทึกรายรับรายจ่ายส่วนตัว พร้อมแดชบอร์ดสรุปรายเดือนและกราฟ
หน้าเว็บเป็นภาษาไทยทั้งหมด แสดงเงินเป็นบาท (เช่น ฿1,234.50) และวันที่แบบไทย (ปี พ.ศ.)

## ฟีเจอร์

- **สมัครสมาชิก / เข้าสู่ระบบ** ด้วยอีเมลและรหัสผ่าน (Supabase Auth) พร้อมยืนยันอีเมล
- **จัดการรายการ** (`/transactions`)
  - เพิ่มรายรับ/รายจ่าย: จำนวนเงิน หมวดหมู่ (กรองตามประเภท) วันที่ และบันทึกช่วยจำ
  - แก้ไขและลบ (มีหน้าต่างยืนยันก่อนลบ)
  - ตรวจข้อมูลด้วย zod ฝั่ง server และข้อความ error ภาษาไทย
- **แดชบอร์ด** (`/dashboard`, หน้าแรกหลัง login)
  - การ์ดสรุป รายรับรวม / รายจ่ายรวม / ยอดคงเหลือ ของเดือนที่เลือก
  - เลือกเดือน/ปี (เก็บใน URL `?month=YYYY-MM` แชร์ลิงก์ได้) คำนวณตามเวลาไทย
  - กราฟโดนัทสัดส่วนรายจ่ายตามหมวด พร้อมตารางจำนวนเงินและเปอร์เซ็นต์
  - กราฟแท่งรายรับ vs รายจ่าย ย้อนหลัง 6 เดือน
- **งบประมาณ** (`/budgets`) ตั้งงบรายเดือนต่อหมวดรายจ่าย แดชบอร์ดแสดงแถบการใช้งบ เตือนเมื่อใช้ถึง 80% และเมื่อเกินงบ
- **รายการประจำ** (`/recurring`) รายรับรายจ่ายที่เกิดทุกเดือน ระบบบันทึกให้อัตโนมัติเมื่อถึงกำหนด (วัน 29–31 ใช้วันสุดท้ายของเดือนที่สั้นกว่า) พร้อมป้าย "ประจำ" ในตารางรายการ
- **ติดตั้งเป็นแอปบนมือถือได้ (PWA)** — มีไอคอนบนหน้าโฮม เปิดแบบเต็มจอ และแสดงหน้า "ออฟไลน์" เมื่อไม่มีเน็ต (ข้อมูลการเงินไม่ถูกแคชในเครื่อง)
- **บัญชีของฉัน** (`/account`, กดที่อีเมลใน navbar) เปลี่ยนรหัสผ่าน (ยืนยันด้วยรหัสปัจจุบัน), เปลี่ยนอีเมล (ต้องกดลิงก์ยืนยัน),
  ส่งออกข้อมูลทั้งหมดเป็น JSON และลบบัญชีถาวร (พิมพ์อีเมล + รหัสผ่านยืนยัน) — ลืมรหัสผ่านขอลิงก์ได้ที่ `/forgot-password`
- **ส่งออก CSV** รายการของเดือนที่เลือกหรือทั้งหมด (เปิดภาษาไทยใน Excel ได้)
- **หมวดหมู่เริ่มต้น** สร้างให้อัตโนมัติเมื่อสมัคร: อาหาร เดินทาง ที่พัก ช้อปปิ้ง สุขภาพ / เงินเดือน รายได้เสริม
- รองรับมือถือ, ใช้คีย์บอร์ดได้, contrast ผ่านเกณฑ์ WCAG AA, สีกราฟแยกได้สำหรับผู้ที่ตาบอดสี

## ความปลอดภัย

- ทุกตารางเปิด **Row Level Security** — ผู้ใช้เห็นและแก้ได้เฉพาะข้อมูลของตัวเอง
- ตรวจผู้ใช้ฝั่ง server ด้วยการ **verify JWT** (`supabase.auth.getClaims()`) ก่อนอ่าน/เขียนข้อมูลทุกครั้ง
- ทุก query ใช้ Supabase client ที่ผูกกับ session ของผู้ใช้ — **ไม่มีการใช้ service role key**
- ฝั่ง browser ได้รับเฉพาะค่า public (URL + publishable key)

## Tech stack

| ส่วน | เทคโนโลยี |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) (App Router, Server Actions, Cache Components) + React 19 |
| ภาษา | TypeScript |
| UI | Tailwind CSS v4, ฟอนต์ Noto Sans Thai |
| Backend / DB / Auth | [Supabase](https://supabase.com) (Postgres + Auth) ผ่าน `@supabase/ssr` |
| กราฟ | [Recharts](https://recharts.org) |
| Validation | [zod](https://zod.dev) |
| Test | [Vitest](https://vitest.dev) |

## โครงสร้างโปรเจกต์

```
src/
  proxy.ts               # refresh session + ส่งคนที่ยังไม่ login ไป /login
  app/
    (app)/dashboard/     # แดชบอร์ด + กราฟ
    (app)/transactions/  # จัดการรายการ + Server Actions
    (auth)/              # หน้า login / signup
    auth/confirm/        # ปลายทางลิงก์ยืนยันอีเมล
  components/            # navbar, modal, ฯลฯ
  lib/                   # auth, supabase clients, validation, ฟังก์ชันรวมยอด/จัดรูปแบบ (+ unit tests)
supabase/migrations/     # SQL: ตาราง, RLS, trigger หมวดเริ่มต้น, สิทธิ์
```

## วิธีรันในเครื่อง

ต้องมี **Node.js 22** ขึ้นไป และโปรเจกต์ Supabase (ดูหัวข้อถัดไป)

```bash
git clone https://github.com/Danupon723/Expense-Tracke.git
cd Expense-Tracke
npm install

# สร้างไฟล์ env แล้วใส่ค่าจาก Supabase
cp .env.example .env.local

npm run dev        # เปิด http://localhost:3000
```

คำสั่งอื่นๆ

```bash
npm test           # unit test (Vitest)
npm run lint       # ESLint
npm run build      # production build
```

## ตัวแปร environment

ดูตัวอย่างใน [`.env.example`](.env.example) — ใส่ค่าจริงใน `.env.local` เท่านั้น (ไฟล์นี้ไม่ถูก commit)

| ชื่อตัวแปร | ได้จาก (Supabase Dashboard) |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → Data API → Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Project Settings → API Keys → Publishable key (`sb_publishable_...`) |

> ⚠️ ห้ามใส่ `service_role` / secret key (`sb_secret_...`) ในโปรเจกต์นี้ ไม่ว่าไฟล์ไหน — แอปไม่จำเป็นต้องใช้

## ตั้งค่า Supabase

1. สร้างโปรเจกต์ที่ [supabase.com/dashboard](https://supabase.com/dashboard) (Postgres 15 ขึ้นไป — โปรเจกต์ใหม่เป็นอยู่แล้ว)
2. **รัน migrations ตามลำดับ** ใน **SQL Editor** (New query → วางเนื้อหาไฟล์ → Run) ทีละไฟล์:
   1. [`supabase/migrations/001_init.sql`](supabase/migrations/001_init.sql) — ตาราง `categories`, `transactions`, index, RLS + policy, trigger สร้างหมวดเริ่มต้นให้ผู้ใช้ใหม่
   2. [`supabase/migrations/002_grants.sql`](supabase/migrations/002_grants.sql) — ให้สิทธิ์ตารางแก่ role `authenticated` (ไม่ให้ `anon`)
   3. [`supabase/migrations/003_budgets.sql`](supabase/migrations/003_budgets.sql) — ตาราง `budgets` (งบรายเดือนต่อหมวด) + RLS + สิทธิ์
   4. [`supabase/migrations/004_recurring.sql`](supabase/migrations/004_recurring.sql) — ตาราง `recurring_transactions`, คอลัมน์ `transactions.recurring_id` + unique index กันซ้ำ, ฟังก์ชัน `generate_recurring_transactions()` (SECURITY INVOKER)
   5. [`supabase/migrations/005_delete_account.sql`](supabase/migrations/005_delete_account.sql) — ฟังก์ชัน `delete_my_account()` (ลบเฉพาะผู้ใช้ที่เรียก, execute ได้เฉพาะ `authenticated`)
3. **ตั้งค่า Auth**
   - Authentication → Sign In / Providers → **Email**: เปิดใช้งาน (แนะนำเปิด *Confirm email*)
   - Authentication → **URL Configuration**:
     - **Site URL**: `http://localhost:3000` (ตอนพัฒนา) หรือ URL จริงหลัง deploy
     - **Redirect URLs**: เพิ่ม `http://localhost:3000/**` และ `https://<โดเมนของคุณ>/**`
   - SMTP ฟรีของ Supabase ส่งอีเมลได้จำกัด — ถ้าใช้งานจริงควรตั้ง Custom SMTP
     (Project Settings → Authentication → SMTP)
4. คัดลอก URL และ Publishable key ไปใส่ `.env.local`

## PWA (ติดตั้งเป็นแอป)

- Manifest: `src/app/manifest.ts` (เสิร์ฟที่ `/manifest.webmanifest`)
- ไอคอน: ต้นฉบับ SVG อยู่ใน `assets/` — แก้แล้วรัน `npm run icons` เพื่อสร้าง PNG ใหม่
- Service worker: `public/sw.js` ลงทะเบียน **เฉพาะ production** (`npm run build && npm start` หรือบน Vercel) ไม่ทำงานตอน `npm run dev`
  - แคชเฉพาะไฟล์ static (`/_next/static`, ไอคอน) และหน้า `/offline`
  - **ไม่แคช** หน้า HTML, ข้อมูลผู้ใช้, Server Actions, `/api/*` (รวม CSV) และคำขอไป Supabase
  - แก้ `sw.js` แล้วต้องเพิ่มเลข `CACHE_VERSION` เสมอ
- ติดตั้งต้องเป็น HTTPS (localhost ได้รับยกเว้น): Android/Chrome → เมนู ⋮ → "ติดตั้งแอป" · iPhone/Safari → แชร์ → "เพิ่มไปยังหน้าจอโฮม"

## Deploy บน Vercel

1. Push โค้ดขึ้น GitHub
2. ที่ [vercel.com/new](https://vercel.com/new) → Import repository นี้ (Vercel ตรวจเจอ Next.js เอง ไม่ต้องตั้ง build command)
3. ใส่ **Environment Variables** ทั้ง 2 ตัวจากตารางด้านบน (Production และ Preview)
4. กด **Deploy**
5. หลังได้โดเมนแล้ว กลับไปที่ Supabase → Authentication → URL Configuration
   - ตั้ง **Site URL** เป็น `https://<โดเมนของคุณ>`
   - เพิ่ม `https://<โดเมนของคุณ>/**` ใน **Redirect URLs** (ถ้าใช้ Preview deployment เพิ่ม `https://*-<ชื่อทีม>.vercel.app/**` ด้วย)
6. ทดสอบสมัครสมาชิกบนโดเมนจริง — ลิงก์ยืนยันอีเมลต้องพากลับมาที่ `/auth/confirm` ของโดเมนนั้น
