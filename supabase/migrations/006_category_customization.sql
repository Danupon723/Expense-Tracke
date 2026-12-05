-- =============================================================================
-- 006_category_customization.sql — ให้ผู้ใช้เลือกสี/ไอคอนของหมวดหมู่เอง + กันชื่อซ้ำแบบไม่สนตัวพิมพ์/ช่องว่าง
-- รันครั้งเดียวใน Supabase SQL Editor (ทั้งไฟล์ทำงานใน transaction เดียว)
--
-- ก่อนรัน: เช็กชื่อซ้ำที่ซ่อนอยู่ (ถ้ามีผลลัพธ์ ต้องแก้/รวมชื่อก่อน ไม่งั้น index จะสร้างไม่ได้)
--   select user_id, type, lower(btrim(name)) as n, count(*)
--   from public.categories group by 1, 2, 3 having count(*) > 1;
--
-- การออกแบบ:
--   * color / icon เก็บเป็น "รหัสจากชุดที่แอปเตรียมไว้" (เช่น 'c3', 'utensils') ไม่ใช่ค่าสี hex
--     → เปลี่ยนโทนสีตามธีมสว่าง/มืดได้ และชุดสี/ไอคอนปรับเพิ่มได้โดยไม่ต้อง migrate
--   * NULL = "อัตโนมัติ" — คือหน้าตาเดิมของหมวดเดิมทั้งหมด (สีตามลำดับชื่อ, ไอคอนเดาจากชื่อ)
--     จึงไม่ต้อง backfill และหมวดเดิมไม่เปลี่ยนหน้าตาเลยจนกว่าผู้ใช้จะเลือกเอง
--   * ตรวจรหัสที่อนุญาตจริงด้วย zod ฝั่งแอป — ฐานข้อมูลกันแค่รูปแบบ (กันข้อความแปลกปลอม/ยาวเกิน)
--   * RLS policy (ระดับแถว) และ GRANT ระดับตารางจาก 001/002 ครอบคลุมคอลัมน์ใหม่อยู่แล้ว
--     ไม่ได้ grant ให้ anon (ตรวจด้วย query ท้ายไฟล์)
-- =============================================================================

begin;

alter table public.categories
  add column color text,
  add column icon  text;

alter table public.categories
  add constraint categories_color_format
    check (color is null or color ~ '^[a-z][a-z0-9_-]{0,23}$'),
  add constraint categories_icon_format
    check (icon  is null or icon  ~ '^[a-z][a-z0-9_-]{0,23}$');

-- ชื่อซ้ำไม่ได้ต่อผู้ใช้ต่อประเภท โดยไม่สนตัวพิมพ์ใหญ่เล็ก/ช่องว่างหัวท้าย
-- (unique (user_id, name, type) เดิมจับได้เฉพาะชื่อที่สะกดตรงกันเป๊ะ — เก็บไว้ ไม่ขัดกัน และ seed ยังใช้ on conflict ของมันได้)
create unique index categories_user_type_lname_key
  on public.categories (user_id, type, lower(btrim(name)));

commit;

-- -----------------------------------------------------------------------------
-- query ตรวจผลหลังรัน (รันแยกต่างหาก)
-- -----------------------------------------------------------------------------
-- 1) คอลัมน์ใหม่ต้องมี color, icon (nullable)
--    select column_name, data_type, is_nullable from information_schema.columns
--    where table_schema = 'public' and table_name = 'categories' order by ordinal_position;
-- 2) constraint + index
--    select conname, pg_get_constraintdef(oid) from pg_constraint
--    where conrelid = 'public.categories'::regclass order by conname;
--    select indexname, indexdef from pg_indexes
--    where schemaname = 'public' and tablename = 'categories';
-- 3) RLS ยังเปิดอยู่ และ anon ไม่มีสิทธิ์ (ต้องได้ 0 แถว)
--    select relrowsecurity from pg_class where oid = 'public.categories'::regclass;   -- true
--    select grantee, privilege_type from information_schema.role_table_grants
--    where table_schema = 'public' and table_name = 'categories' and grantee in ('anon', 'public');
-- 4) หมวดเดิมไม่เปลี่ยน: ทุกแถวยังเป็น null (อัตโนมัติ)
--    select count(*) total, count(color) with_color, count(icon) with_icon from public.categories;
