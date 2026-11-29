-- =============================================================================
-- 001_init.sql — Expense Tracker: ตาราง categories / transactions + RLS
-- รันครั้งเดียวใน Supabase SQL Editor (ทั้งไฟล์ทำงานใน transaction เดียว)
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 1) categories — หมวดหมู่รายรับ/รายจ่ายของผู้ใช้แต่ละคน
-- -----------------------------------------------------------------------------
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid()
              references auth.users (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 50),
  type        text not null check (type in ('income', 'expense')),
  created_at  timestamptz not null default now(),

  -- ชื่อหมวดซ้ำไม่ได้ภายในผู้ใช้คนเดียว + ประเภทเดียวกัน
  constraint categories_user_name_type_key unique (user_id, name, type),
  -- ให้ transactions อ้างอิง (id, user_id) ได้ เพื่อบังคับว่าใช้หมวดของตัวเองเท่านั้น
  constraint categories_id_user_key unique (id, user_id)
);

-- -----------------------------------------------------------------------------
-- 2) transactions — รายการรับ/จ่าย
-- -----------------------------------------------------------------------------
create table public.transactions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid()
               references auth.users (id) on delete cascade,
  category_id  uuid,
  type         text not null check (type in ('income', 'expense')),
  amount       numeric(12, 2) not null check (amount > 0),
  note         text check (note is null or char_length(note) <= 500),
  occurred_on  date not null default current_date,
  created_at   timestamptz not null default now(),

  -- FK แบบ composite: category ต้องเป็นของ user คนเดียวกัน
  -- ลบ category แล้วตั้งเฉพาะ category_id เป็น null (ไม่แตะ user_id) — ต้องใช้ Postgres 15+
  constraint transactions_category_fkey
    foreign key (category_id, user_id)
    references public.categories (id, user_id)
    on delete set null (category_id)
);

create index transactions_user_occurred_on_idx
  on public.transactions (user_id, occurred_on);

-- index สำหรับ FK (ช่วยตอนลบ category)
create index transactions_category_id_idx
  on public.transactions (category_id);

-- -----------------------------------------------------------------------------
-- 3) Row Level Security — เห็น/แก้ได้เฉพาะแถวของตัวเอง
--    ใช้ (select auth.uid()) เพื่อให้ Postgres คำนวณครั้งเดียวต่อ query (เร็วกว่า)
-- -----------------------------------------------------------------------------
alter table public.categories   enable row level security;
alter table public.transactions enable row level security;

-- categories
create policy "categories_select_own" on public.categories
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "categories_insert_own" on public.categories
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "categories_update_own" on public.categories
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "categories_delete_own" on public.categories
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- transactions
create policy "transactions_select_own" on public.transactions
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "transactions_insert_own" on public.transactions
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "transactions_update_own" on public.transactions
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "transactions_delete_own" on public.transactions
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- 4) หมวดหมู่เริ่มต้นสำหรับผู้ใช้ใหม่
-- -----------------------------------------------------------------------------
create or replace function public.seed_default_categories(p_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.categories (user_id, name, type)
  values
    (p_user_id, 'อาหาร',      'expense'),
    (p_user_id, 'เดินทาง',    'expense'),
    (p_user_id, 'ที่พัก',      'expense'),
    (p_user_id, 'ช้อปปิ้ง',    'expense'),
    (p_user_id, 'สุขภาพ',     'expense'),
    (p_user_id, 'เงินเดือน',   'income'),
    (p_user_id, 'รายได้เสริม', 'income')
  on conflict (user_id, name, type) do nothing;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.seed_default_categories(new.id);
  return new;
end;
$$;

-- ฟังก์ชันทั้งสองเป็น security definer → ห้ามเรียกผ่าน API ได้ตรงๆ
revoke execute on function public.seed_default_categories(uuid) from public, anon, authenticated;
revoke execute on function public.handle_new_user()             from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ผู้ใช้ที่สมัครไว้ก่อนรัน migration นี้ ก็ได้หมวดเริ่มต้นด้วย
select public.seed_default_categories(u.id) from auth.users u;

commit;
