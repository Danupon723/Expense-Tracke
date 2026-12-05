-- =============================================================================
-- 007_tighten_grants.sql — ปิดสิทธิ์ระดับตารางของ anon และตัดสิทธิ์ที่เกินจำเป็นของ authenticated
-- รันครั้งเดียวใน Supabase SQL Editor (ทั้งไฟล์อยู่ใน transaction เดียว) — รันซ้ำได้ ไม่เกิดผลเสีย
--
-- ที่มา: Supabase ให้สิทธิ์ตารางใหม่ใน schema public แก่ anon / authenticated / service_role อัตโนมัติ
--   * 001/002 (categories, transactions) ไม่เคย revoke จาก anon (003/004 revoke แล้ว)
--   * `grant select, insert, update, delete ... to authenticated` ไม่ได้ลบสิทธิ์ truncate/references/trigger
--     ที่ได้มาแต่แรก — truncate ข้าม RLS (เข้าถึงได้เฉพาะผ่านการเชื่อมต่อ SQL ตรง ไม่ผ่าน Data API)
-- ตอนนี้ RLS กัน anon ไว้อยู่แล้ว (policy เป็นของ authenticated เท่านั้น) — ไฟล์นี้เพิ่มชั้นป้องกันอีกชั้น
--
-- ผลต่อแอป: ไม่มี — แอปเรียก Data API ด้วยสิทธิ์ authenticated (select/insert/update/delete) เท่านั้น
-- service_role ไม่ถูกแตะ (แอปนี้ไม่ใช้)
-- =============================================================================

begin;

-- anon: ไม่ต้องมีสิทธิ์ใดๆ กับตารางข้อมูลผู้ใช้ทั้ง 4 ตาราง
revoke all on table
  public.categories,
  public.transactions,
  public.budgets,
  public.recurring_transactions
from anon;

-- authenticated: เหลือเฉพาะ 4 สิทธิ์ที่แอปใช้ (RLS คุมระดับแถว)
revoke truncate, references, trigger on table
  public.categories,
  public.transactions,
  public.budgets,
  public.recurring_transactions
from authenticated;

grant select, insert, update, delete on table
  public.categories,
  public.transactions,
  public.budgets,
  public.recurring_transactions
to authenticated;

commit;

notify pgrst, 'reload schema';

-- -----------------------------------------------------------------------------
-- query ตรวจผลหลังรัน (รันแยกต่างหาก)
-- -----------------------------------------------------------------------------
-- 1) anon ต้องไม่มีสิทธิ์อะไรเลย (ต้องได้ 0 แถว)
--    select table_name, privilege_type from information_schema.role_table_grants
--    where table_schema = 'public' and grantee = 'anon'
--      and table_name in ('categories', 'transactions', 'budgets', 'recurring_transactions');
-- 2) authenticated ต้องเหลือแค่ DELETE, INSERT, SELECT, UPDATE ตารางละ 4 แถว (รวม 16)
--    select table_name, privilege_type from information_schema.role_table_grants
--    where table_schema = 'public' and grantee = 'authenticated'
--      and table_name in ('categories', 'transactions', 'budgets', 'recurring_transactions')
--    order by 1, 2;
-- 3) รัน supabase/tests/rls_check.sql อีกครั้ง — ทุกข้อต้องเป็น PASS
