-- =============================================================================
-- 003_budgets.sql — งบประมาณรายเดือนแยกหมวดหมู่รายจ่าย
-- งบ 1 ค่าต่อหมวด ใช้กับทุกเดือน (เทียบกับยอดรายจ่ายของเดือนที่เลือก)
-- รันใน Supabase SQL Editor ครั้งเดียว (ทั้งไฟล์อยู่ใน transaction เดียว)
-- =============================================================================

begin;

create table public.budgets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid()
              references auth.users (id) on delete cascade,
  category_id uuid not null,
  amount      numeric(12, 2) not null check (amount > 0),
  created_at  timestamptz not null default now(),

  -- 1 หมวด มีงบได้ 1 ค่าต่อผู้ใช้
  constraint budgets_user_category_key unique (user_id, category_id),

  -- FK แบบ composite (เหมือน transactions): หมวดต้องเป็นของผู้ใช้คนเดียวกัน
  -- (FK ไม่ผ่าน RLS — ถ้าอ้างแค่ category_id ผู้ใช้จะผูกงบกับหมวดของคนอื่นได้)
  -- ลบหมวด → ลบงบของหมวดนั้นด้วย
  constraint budgets_category_fkey
    foreign key (category_id, user_id)
    references public.categories (id, user_id)
    on delete cascade
);

-- ช่วยตอนลบหมวด (cascade) — unique ด้านบนขึ้นต้นด้วย user_id จึงใช้แทนไม่ได้
create index budgets_category_id_idx on public.budgets (category_id);

-- -----------------------------------------------------------------------------
-- Row Level Security — เห็น/แก้ได้เฉพาะงบของตัวเอง
-- -----------------------------------------------------------------------------
alter table public.budgets enable row level security;

create policy "budgets_select_own" on public.budgets
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "budgets_insert_own" on public.budgets
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "budgets_update_own" on public.budgets
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "budgets_delete_own" on public.budgets
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- สิทธิ์ระดับตาราง: authenticated เท่านั้น (anon ไม่ได้อะไรเลย)
-- -----------------------------------------------------------------------------
revoke all on table public.budgets from anon;
grant select, insert, update, delete on table public.budgets to authenticated;

commit;
