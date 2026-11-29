-- =============================================================================
-- 004_recurring.sql — รายการประจำ (recurring) เช่น เงินเดือน ค่าเช่า ค่าโทรศัพท์
-- รันใน Supabase SQL Editor ครั้งเดียว (ทั้งไฟล์อยู่ใน transaction เดียว)
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 1) recurring_transactions — แม่แบบรายการที่เกิดซ้ำทุกเดือน
-- -----------------------------------------------------------------------------
create table public.recurring_transactions (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid()
                    references auth.users (id) on delete cascade,
  category_id       uuid,
  type              text not null check (type in ('income', 'expense')),
  amount            numeric(12, 2) not null check (amount > 0),
  note              text check (note is null or char_length(note) <= 500),
  day_of_month      int not null check (day_of_month between 1 and 31),
  start_date        date not null default ((now() at time zone 'Asia/Bangkok')::date),
  end_date          date,
  is_active         boolean not null default true,
  last_generated_on date,
  created_at        timestamptz not null default now(),

  constraint recurring_end_after_start check (end_date is null or end_date >= start_date),

  -- ให้ transactions อ้างอิง (id, user_id) ได้ → บังคับว่าเป็นรายการประจำของเจ้าของเดียวกัน
  constraint recurring_transactions_id_user_key unique (id, user_id),

  -- FK แบบ composite (เหมือน transactions/budgets): หมวดต้องเป็นของผู้ใช้คนเดียวกัน
  -- (FK ไม่ผ่าน RLS — ถ้าอ้างแค่ category_id จะผูกกับหมวดของคนอื่นได้)
  -- ลบหมวด → ตั้งเฉพาะ category_id เป็น null (Postgres 15+)
  constraint recurring_transactions_category_fkey
    foreign key (category_id, user_id)
    references public.categories (id, user_id)
    on delete set null (category_id)
);

create index recurring_transactions_user_id_idx on public.recurring_transactions (user_id);
create index recurring_transactions_category_id_idx on public.recurring_transactions (category_id);

-- -----------------------------------------------------------------------------
-- 2) transactions.recurring_id — รายการที่สร้างจากรายการประจำ
-- -----------------------------------------------------------------------------
alter table public.transactions
  add column recurring_id uuid,
  -- composite FK: รายการประจำต้องเป็นของเจ้าของรายการเดียวกัน
  -- ลบรายการประจำ → รายการที่สร้างไปแล้วยังอยู่ แค่ recurring_id เป็น null
  add constraint transactions_recurring_fkey
    foreign key (recurring_id, user_id)
    references public.recurring_transactions (id, user_id)
    on delete set null (recurring_id);

-- กันรายการซ้ำ: รายการประจำหนึ่งตัวสร้างได้ 1 รายการต่อวัน
-- (ขึ้นต้นด้วย recurring_id จึงช่วยตอนลบรายการประจำ (set null) ด้วย)
create unique index transactions_recurring_occurred_on_key
  on public.transactions (recurring_id, occurred_on)
  where recurring_id is not null;

-- -----------------------------------------------------------------------------
-- 3) Row Level Security + สิทธิ์ (authenticated เท่านั้น)
-- -----------------------------------------------------------------------------
alter table public.recurring_transactions enable row level security;

create policy "recurring_select_own" on public.recurring_transactions
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "recurring_insert_own" on public.recurring_transactions
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "recurring_update_own" on public.recurring_transactions
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "recurring_delete_own" on public.recurring_transactions
  for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on table public.recurring_transactions from anon;
grant select, insert, update, delete on table public.recurring_transactions to authenticated;

-- -----------------------------------------------------------------------------
-- 4) generate_recurring_transactions() — สร้างรายการที่ถึงกำหนดของผู้ใช้ปัจจุบัน
--
-- • SECURITY INVOKER: ทำงานด้วยสิทธิ์ของผู้เรียก → RLS ของทุกตารางมีผล
--   (อ่าน/เขียนได้เฉพาะแถวของตัวเอง แม้ไม่มี where ก็ตาม)
-- • search_path = '' : ทุกชื่ออ้างแบบเต็ม (public.xxx) กันการแทรก object ปลอม
-- • "วันนี้" ตามเวลา Asia/Bangkok
-- • day_of_month เกินจำนวนวันของเดือน → ใช้วันสุดท้ายของเดือน (31 → 28/29/30)
-- • ดูย้อนหลังไม่เกิน 24 เดือน (เดือนนี้ + 23 เดือนก่อนหน้า) ต่อการเรียก 1 ครั้ง
-- • สร้างเฉพาะงวดที่ "หลัง" last_generated_on → ถ้าผู้ใช้ลบรายการที่สร้างไปแล้ว จะไม่ถูกสร้างใหม่
-- • on conflict do nothing (unique index ด้านบน) → เรียกซ้ำ/พร้อมกันได้ปลอดภัย ไม่เกิดรายการซ้ำ
-- • คืนค่า = จำนวนรายการที่สร้างใหม่
-- -----------------------------------------------------------------------------
create or replace function public.generate_recurring_transactions()
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_today    date := (now() at time zone 'Asia/Bangkok')::date;
  v_inserted integer;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  with due as (
    select r.id as recurring_id, r.user_id, r.type, r.amount, r.category_id, r.note, d.occurred_on
    from public.recurring_transactions r
    cross join lateral (
      select (
        m.month_start::date
        + least(
            r.day_of_month,
            extract(day from (m.month_start + interval '1 month' - interval '1 day'))::int
          ) - 1
      ) as occurred_on
      from generate_series(
        greatest(
          date_trunc('month', r.start_date::timestamp),
          date_trunc('month', v_today::timestamp) - interval '23 months'
        ),
        date_trunc('month', v_today::timestamp),
        interval '1 month'
      ) as m(month_start)
    ) d
    where r.user_id = v_uid
      and r.is_active
      and d.occurred_on >= r.start_date
      and d.occurred_on <= v_today
      and (r.end_date is null or d.occurred_on <= r.end_date)
      and (r.last_generated_on is null or d.occurred_on > r.last_generated_on)
  ),
  inserted as (
    insert into public.transactions (user_id, type, amount, category_id, note, occurred_on, recurring_id)
    select user_id, type, amount, category_id, note, occurred_on, recurring_id
    from due
    on conflict do nothing
    returning 1
  ),
  marked as (
    update public.recurring_transactions r
       set last_generated_on = g.max_due
      from (select recurring_id, max(occurred_on) as max_due from due group by recurring_id) g
     where r.id = g.recurring_id
    returning 1
  )
  select count(*)::int into v_inserted from inserted;

  return v_inserted;
end;
$$;

-- ฟังก์ชันได้ EXECUTE ให้ PUBLIC โดยค่าเริ่มต้น → เอาออก แล้วให้เฉพาะ authenticated
revoke execute on function public.generate_recurring_transactions() from public, anon;
grant execute on function public.generate_recurring_transactions() to authenticated;

commit;

-- ให้ Data API (PostgREST) เห็นตาราง/ฟังก์ชันใหม่ทันที
notify pgrst, 'reload schema';
