-- =============================================================================
-- 008_transactions_search_indexes.sql — index เสริมสำหรับค้นหา/กรอง/เรียงในหน้า /transactions (ไม่บังคับ)
-- รันใน Supabase SQL Editor เมื่อผู้ใช้มีรายการเยอะ (หลักพันขึ้นไป/คน หรือตารางรวมหลายแสนแถว)
-- ถ้ายังมีรายการน้อย ข้ามไฟล์นี้ได้ — แอปทำงานถูกต้องเหมือนเดิม แค่ query บางแบบสแกนมากกว่า
--
-- query ของหน้านี้ (ทุกตัวมี user_id = auth.uid() จาก RLS):
--   * เรียงวัน        order by occurred_on, created_at, id       → ใช้ index เดิม (user_id, occurred_on) จาก 001 ได้อยู่แล้ว
--   * กรองหมวด        where category_id in (...) and occurred_on between ...   → (1) ด้านล่าง
--   * เรียงตามจำนวนเงิน / ช่วงจำนวนเงิน   order by amount, where amount between ...  → (2) ด้านล่าง
--   * ค้นบันทึกช่วยจำ  where note ilike '%คำค้น%'                 → (3) ด้านล่าง (ilike แบบ %...% ใช้ btree ไม่ได้)
--
-- ราคาที่ต้องจ่าย: index ทุกตัวทำให้ insert/update รายการช้าลงเล็กน้อยและกินพื้นที่เพิ่ม
--   (3) ใหญ่สุดเพราะเก็บ trigram ของข้อความ — ถ้าไม่ค่อยได้ค้นข้อความ ตัด (3) ออกได้
-- สร้าง index จะล็อกตารางสั้นๆ ระหว่างสร้าง (ตารางเล็ก = เสี้ยววินาที) — รันช่วงที่ไม่มีคนใช้เยอะ
-- รันซ้ำได้ (if not exists)
-- =============================================================================

begin;

-- (3) ต้องใช้ pg_trgm — Supabase เก็บ extension ไว้ใน schema "extensions"
create extension if not exists pg_trgm with schema extensions;

-- (1) กรองตามหมวด + ช่วงวันที่ + เรียงวัน
create index if not exists transactions_user_category_occurred_idx
  on public.transactions (user_id, category_id, occurred_on desc);

-- (2) เรียง/กรองตามจำนวนเงิน
create index if not exists transactions_user_amount_idx
  on public.transactions (user_id, amount);

-- (3) ค้นข้อความในบันทึกช่วยจำแบบ ilike '%คำ%' (ตัวอักษรไทยใช้ได้ — trigram ทำงานกับอักขระใดก็ได้)
create index if not exists transactions_note_trgm_idx
  on public.transactions using gin (note extensions.gin_trgm_ops);

commit;

-- -----------------------------------------------------------------------------
-- ตรวจผลหลังรัน (รันแยกต่างหาก)
-- -----------------------------------------------------------------------------
-- 1) index ต้องมีครบ 3 ตัว
--    select indexname from pg_indexes where schemaname = 'public' and tablename = 'transactions' order by 1;
-- 2) ดูว่า query ใช้ index จริงไหม (ตารางเล็ก planner อาจเลือก seq scan เองซึ่งปกติ — ลองเมื่อมีข้อมูลเยอะ)
--    explain select id from public.transactions where note ilike '%กาแฟ%';
-- 3) ถ้าไม่ต้องการแล้ว ลบได้ ไม่กระทบข้อมูล:
--    drop index if exists public.transactions_user_category_occurred_idx, public.transactions_user_amount_idx, public.transactions_note_trgm_idx;
