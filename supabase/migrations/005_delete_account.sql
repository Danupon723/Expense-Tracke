-- =============================================================================
-- 005_delete_account.sql — ให้ผู้ใช้ลบบัญชีของตัวเอง (ข้อมูลทั้งหมด + แถวใน auth.users)
-- รันใน Supabase SQL Editor ครั้งเดียว (ทั้งไฟล์อยู่ใน transaction เดียว)
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- delete_my_account()
--
-- • SECURITY DEFINER: ทำงานด้วยสิทธิ์เจ้าของฟังก์ชัน (postgres) จึงลบแถวใน auth.users ได้
--   → อันตรายถ้าเขียนหลวม จึงจำกัดเข้มงวด:
--     - ไม่รับ parameter ใดๆ — ลบได้เฉพาะ auth.uid() (ผู้ใช้จาก JWT ของคำขอ) เท่านั้น
--     - ไม่ login (auth.uid() เป็น null) → raise exception ทันที
--     - search_path = '' และอ้างชื่อแบบเต็ม schema ทุกจุด กันการแทรก object ปลอม
--     - RLS ไม่มีผล (DEFINER) → ทุกคำสั่งกรอง user_id = v_uid เองทุกครั้ง
-- • ลำดับการลบไม่ผิด foreign key:
--     transactions        (อ้าง categories และ recurring_transactions)
--     recurring_transactions (อ้าง categories)
--     budgets             (อ้าง categories)
--     categories
--     auth.users          (session/identity ของ Supabase Auth ถูกลบตาม FK ของ Auth เอง)
--   (ตารางของเราอ้าง auth.users แบบ on delete cascade อยู่แล้ว แต่ลบเองตามลำดับให้ชัดเจน)
-- • JWT ที่ออกไปแล้วยังใช้ได้จนหมดอายุ → แอปต้อง signOut ทันทีหลังเรียก
--   (และ RLS จะไม่เจอข้อมูลใดๆ อีก เพราะลบหมดแล้ว)
-- -----------------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  delete from public.transactions           where user_id = v_uid;
  delete from public.recurring_transactions where user_id = v_uid;
  delete from public.budgets                where user_id = v_uid;
  delete from public.categories             where user_id = v_uid;

  delete from auth.users where id = v_uid;
end;
$$;

-- ฟังก์ชันได้ EXECUTE ให้ PUBLIC โดยค่าเริ่มต้น และ Supabase grant ให้ anon/service_role อัตโนมัติ
-- → เอาออกทั้งหมด แล้วให้เฉพาะผู้ใช้ที่ login (authenticated)
revoke execute on function public.delete_my_account() from public, anon, service_role;
grant execute on function public.delete_my_account() to authenticated;

commit;

-- ให้ Data API (PostgREST) เห็นฟังก์ชันใหม่ทันที
notify pgrst, 'reload schema';
