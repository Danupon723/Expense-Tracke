-- =============================================================================
-- rls_check.sql — ตรวจ RLS / สิทธิ์ของตารางข้อมูลผู้ใช้ (อ่านผลอย่างเดียว ไม่บันทึกอะไรจริง)
--
-- วิธีใช้ (Supabase Dashboard > SQL Editor):
--   1) หา uuid ของผู้ใช้จริง 2 คน:  select id, email from auth.users order by created_at limit 10;
--   2) แทนค่า USER_A_ID และ USER_B_ID ด้านล่าง (ค้นหาทั้งไฟล์ — มีตัวละ 1 จุดใน DO block)
--      โดยใส่ uuid ในเครื่องหมาย ' ' เช่น 'e0a1...'  (ห้ามเป็นคนเดียวกัน)
--   3) กด Run ทั้งไฟล์ (ต้องรันทั้งไฟล์ในครั้งเดียว ไม่ใช่เลือกบางส่วน)
--   4) อ่านผล: แถว PASS / FAIL ในตารางผลลัพธ์ (และ NOTICE ในแท็บ messages ถ้ามี)
--
-- ความปลอดภัยของการทดสอบ:
--   * ทั้งไฟล์อยู่ใน BEGIN ... ROLLBACK → ข้อมูลทดสอบ/การแก้ไขทุกอย่างถูกยกเลิกเสมอ
--   * ข้อมูลทดสอบใช้ชื่อขึ้นต้น "__rls_check__" ไม่แตะแถวจริงของผู้ใช้
--   * ไม่เรียก delete_my_account() ในฐานะผู้ใช้จริง (ทดสอบเฉพาะ anon ซึ่งต้องถูกปฏิเสธ + ตรวจสิทธิ์ด้วย has_function_privilege)
--   * ถ้ามี error ระหว่างรัน transaction จะค้างสถานะ aborted → รัน  ROLLBACK;  แล้วแก้ค่า placeholder
-- =============================================================================

begin;

do $rls$
declare
  v_a_txt text := 'USER_A_ID';   -- << แทนด้วย uuid ผู้ใช้ A
  v_b_txt text := 'USER_B_ID';   -- << แทนด้วย uuid ผู้ใช้ B
  v_a uuid;
  v_b uuid;

  v_tables  text[] := array['categories', 'transactions', 'budgets', 'recurring_transactions'];
  v_t       text;
  v_ids     jsonb := '{}'::jsonb;   -- { table: { a: uuid, b: uuid } }
  v_sums    jsonb := '{}'::jsonb;   -- checksum ของแถว B ก่อนทดสอบ
  v_res     jsonb := '[]'::jsonb;   -- [{ n: ชื่อเทสต์, ok: bool, d: รายละเอียด }]
  v_report  text  := '';

  v_cat_a uuid; v_cat_b uuid;
  v_row_a uuid; v_row_b uuid;
  v_sql   text;
  v_ok    boolean;
  v_d     text;
  v_n     bigint;
  v_cnt   int;
  v_sum   text;
  v_item  jsonb;
begin
  -- ---------------------------------------------------------------------------
  -- 0) ตรวจ placeholder และผู้ใช้
  -- ---------------------------------------------------------------------------
  if v_a_txt = 'USER_A_ID' or v_b_txt = 'USER_B_ID' then
    raise exception 'ยังไม่ได้แทนค่า USER_A_ID / USER_B_ID ด้านบนของ DO block';
  end if;
  v_a := v_a_txt::uuid;
  v_b := v_b_txt::uuid;
  if v_a = v_b then raise exception 'USER_A_ID ต้องไม่ใช่คนเดียวกับ USER_B_ID'; end if;
  if (select count(*) from auth.users where id in (v_a, v_b)) <> 2 then
    raise exception 'ไม่พบผู้ใช้ทั้งสองคนใน auth.users — ตรวจ uuid อีกครั้ง';
  end if;

  -- ---------------------------------------------------------------------------
  -- 1) โครงสร้าง (รันในฐานะเจ้าของ): RLS เปิด, policy ครบ 4 คำสั่ง, ผูก auth.uid(), สิทธิ์ของ anon
  -- ---------------------------------------------------------------------------
  foreach v_t in array v_tables loop
    v_ok := (select c.relrowsecurity from pg_class c where c.oid = ('public.' || v_t)::regclass);
    v_res := v_res || jsonb_build_array(jsonb_build_object('n', format('[%s] เปิด RLS', v_t), 'ok', coalesce(v_ok, false)));

    select count(distinct cmd) into v_cnt from pg_policies
      where schemaname = 'public' and tablename = v_t and cmd in ('SELECT', 'INSERT', 'UPDATE', 'DELETE');
    v_res := v_res || jsonb_build_array(jsonb_build_object('n', format('[%s] มี policy ครบ select/insert/update/delete', v_t), 'ok', v_cnt = 4, 'd', format('พบ %s จาก 4 คำสั่ง', v_cnt)));

    -- policy ทุกตัวต้องจำกัดเฉพาะ authenticated, ผูก auth.uid(), และ insert/update มี with check
    select count(*) into v_cnt from pg_policies
      where schemaname = 'public' and tablename = v_t
        and (roles <> '{authenticated}'::name[]
             or (cmd in ('SELECT', 'UPDATE', 'DELETE') and coalesce(qual, '') not like '%auth.uid()%')
             or (cmd in ('INSERT', 'UPDATE') and coalesce(with_check, '') not like '%auth.uid()%'));
    v_res := v_res || jsonb_build_array(jsonb_build_object('n', format('[%s] policy ผูก user_id = auth.uid() และ insert/update มี with check', v_t), 'ok', v_cnt = 0, 'd', format('policy ที่ผิดเงื่อนไข %s ตัว', v_cnt)));

    -- anon ต้องไม่มีสิทธิ์ระดับตารางใดๆ (ป้องกันซ้อนชั้นนอกเหนือจาก RLS)
    select string_agg(p, ', ') into v_d
      from unnest(array['select', 'insert', 'update', 'delete', 'truncate', 'references', 'trigger']) p
      where has_table_privilege('anon', 'public.' || v_t, p);
    v_res := v_res || jsonb_build_array(jsonb_build_object('n', format('[%s] anon ไม่มีสิทธิ์ระดับตาราง (GRANT)', v_t), 'ok', v_d is null, 'd', 'anon มี: ' || coalesce(v_d, '-')));

    -- authenticated ควรมีเฉพาะ 4 สิทธิ์พื้นฐาน (ไม่มี truncate/references/trigger ซึ่งข้าม RLS)
    select string_agg(p, ', ') into v_d
      from unnest(array['truncate', 'references', 'trigger']) p
      where has_table_privilege('authenticated', 'public.' || v_t, p);
    v_res := v_res || jsonb_build_array(jsonb_build_object('n', format('[%s] authenticated ไม่มีสิทธิ์ truncate/references/trigger', v_t), 'ok', v_d is null, 'd', 'authenticated มี: ' || coalesce(v_d, '-')));
  end loop;

  -- ฟังก์ชัน: anon เรียกไม่ได้ทั้งหมด; ฟังก์ชัน security definer ภายในห้าม authenticated เรียกตรงๆ
  v_res := v_res || jsonb_build_array(
    jsonb_build_object('n', 'delete_my_account(): anon ไม่มีสิทธิ์ EXECUTE', 'ok', not has_function_privilege('anon', 'public.delete_my_account()', 'execute')),
    jsonb_build_object('n', 'delete_my_account(): authenticated มีสิทธิ์ (ผู้ใช้ลบบัญชีตัวเองได้)', 'ok', has_function_privilege('authenticated', 'public.delete_my_account()', 'execute')),
    jsonb_build_object('n', 'generate_recurring_transactions(): anon ไม่มีสิทธิ์ EXECUTE', 'ok', not has_function_privilege('anon', 'public.generate_recurring_transactions()', 'execute')),
    jsonb_build_object('n', 'seed_default_categories(): anon/authenticated ไม่มีสิทธิ์ EXECUTE', 'ok', not has_function_privilege('anon', 'public.seed_default_categories(uuid)', 'execute') and not has_function_privilege('authenticated', 'public.seed_default_categories(uuid)', 'execute')),
    jsonb_build_object('n', 'handle_new_user(): anon/authenticated ไม่มีสิทธิ์ EXECUTE', 'ok', not has_function_privilege('anon', 'public.handle_new_user()', 'execute') and not has_function_privilege('authenticated', 'public.handle_new_user()', 'execute'))
  );

  -- ---------------------------------------------------------------------------
  -- 2) สร้างข้อมูลทดสอบของ A และ B (ในฐานะเจ้าของ ข้าม RLS) — จะถูก ROLLBACK ทั้งหมด
  -- ---------------------------------------------------------------------------
  insert into public.categories (user_id, name, type) values (v_a, '__rls_check__ A', 'expense') returning id into v_cat_a;
  insert into public.categories (user_id, name, type) values (v_b, '__rls_check__ B', 'expense') returning id into v_cat_b;
  v_ids := jsonb_build_object('categories', jsonb_build_object('a', v_cat_a, 'b', v_cat_b));

  insert into public.transactions (user_id, type, amount, note) values (v_a, 'expense', 1, '__rls_check__ A') returning id into v_row_a;
  insert into public.transactions (user_id, type, amount, note) values (v_b, 'expense', 1, '__rls_check__ B') returning id into v_row_b;
  v_ids := v_ids || jsonb_build_object('transactions', jsonb_build_object('a', v_row_a, 'b', v_row_b));

  insert into public.budgets (user_id, category_id, amount) values (v_a, v_cat_a, 1) returning id into v_row_a;
  insert into public.budgets (user_id, category_id, amount) values (v_b, v_cat_b, 1) returning id into v_row_b;
  v_ids := v_ids || jsonb_build_object('budgets', jsonb_build_object('a', v_row_a, 'b', v_row_b));

  insert into public.recurring_transactions (user_id, type, amount, day_of_month, note) values (v_a, 'expense', 1, 1, '__rls_check__ A') returning id into v_row_a;
  insert into public.recurring_transactions (user_id, type, amount, day_of_month, note) values (v_b, 'expense', 1, 1, '__rls_check__ B') returning id into v_row_b;
  v_ids := v_ids || jsonb_build_object('recurring_transactions', jsonb_build_object('a', v_row_a, 'b', v_row_b));

  -- checksum ของแถว B ก่อนทดสอบ (ไว้เทียบว่าไม่ถูกแตะ)
  foreach v_t in array v_tables loop
    execute format('select md5(t::text) from public.%I t where id = %L', v_t, v_ids -> v_t ->> 'b') into v_sum;
    v_sums := v_sums || jsonb_build_object(v_t, v_sum);
  end loop;

  -- ---------------------------------------------------------------------------
  -- 3) ในฐานะผู้ใช้ A (authenticated + JWT claims ของ A)
  -- ---------------------------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', v_a::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  execute 'set local role authenticated';

  v_res := v_res || jsonb_build_array(jsonb_build_object('n', 'auth.uid() ในเซสชันจำลอง = A', 'ok', auth.uid() = v_a));

  foreach v_t in array v_tables loop
    v_row_a := (v_ids -> v_t ->> 'a')::uuid;
    v_row_b := (v_ids -> v_t ->> 'b')::uuid;

    -- (ก) select: ต้องเห็นแถวของตัวเอง (เทสต์ใช้ได้จริง) และไม่เห็นแถวของใครอื่นเลย
    execute format('select count(*) from public.%I where id = %L', v_t, v_row_a) into v_n;
    v_res := v_res || jsonb_build_array(jsonb_build_object('n', format('A [%s] select เห็นแถวของตัวเอง', v_t), 'ok', v_n = 1));
    execute format('select count(*) from public.%I where id = %L', v_t, v_row_b) into v_n;
    v_res := v_res || jsonb_build_array(jsonb_build_object('n', format('A [%s] select ไม่เห็นแถวของ B (ตาม id)', v_t), 'ok', v_n = 0, 'd', format('เห็น %s แถว', v_n)));
    execute format('select count(*) from public.%I where user_id <> %L', v_t, v_a) into v_n;
    v_res := v_res || jsonb_build_array(jsonb_build_object('n', format('A [%s] select ไม่เห็นแถวของผู้ใช้อื่นเลย', v_t), 'ok', v_n = 0, 'd', format('เห็นแถวคนอื่น %s แถว', v_n)));

    -- (ข) insert โดยใส่ user_id ของ B → ต้อง error 42501 (ฝ่าฝืน RLS)
    v_sql := case v_t
      when 'categories' then format('insert into public.categories (user_id, name, type) values (%L, %L, %L)', v_b, '__rls_check__ forged', 'expense')
      when 'transactions' then format('insert into public.transactions (user_id, type, amount, note) values (%L, %L, 1, %L)', v_b, 'expense', '__rls_check__ forged')
      when 'budgets' then format('insert into public.budgets (user_id, category_id, amount) values (%L, %L, 1)', v_b, v_cat_b)
      when 'recurring_transactions' then format('insert into public.recurring_transactions (user_id, type, amount, day_of_month) values (%L, %L, 1, 1)', v_b, 'expense')
    end;
    v_ok := false; v_d := 'insert สำเร็จ (ไม่ควรสำเร็จ)';
    begin
      execute v_sql;
    exception
      when insufficient_privilege then v_ok := true; v_d := null;
      when others then v_ok := false; v_d := format('error อื่นที่ไม่ใช่ RLS: %s', sqlstate);
    end;
    v_res := v_res || jsonb_build_array(jsonb_build_object('n', format('A [%s] insert โดยใส่ user_id ของ B ถูกปฏิเสธ (42501)', v_t), 'ok', v_ok, 'd', v_d));

    -- (ค) update แถวของ B → กระทบ 0 แถว
    v_sql := case v_t
      when 'categories' then format('update public.categories set name = %L where id = %L', '__rls_check__ hacked', v_row_b)
      when 'transactions' then format('update public.transactions set note = %L where id = %L', '__rls_check__ hacked', v_row_b)
      when 'budgets' then format('update public.budgets set amount = 999 where id = %L', v_row_b)
      when 'recurring_transactions' then format('update public.recurring_transactions set note = %L where id = %L', '__rls_check__ hacked', v_row_b)
    end;
    execute v_sql;
    get diagnostics v_n = row_count;
    v_res := v_res || jsonb_build_array(jsonb_build_object('n', format('A [%s] update แถวของ B กระทบ 0 แถว', v_t), 'ok', v_n = 0, 'd', format('กระทบ %s แถว', v_n)));

    -- (ค2) update แถวของตัวเอง ให้ user_id เป็น B (ยึดแถวให้คนอื่น/ขโมยเข้าบัญชีอื่น) → ต้อง error 42501
    v_ok := false; v_d := 'update สำเร็จ (ไม่ควรสำเร็จ)';
    begin
      execute format('update public.%I set user_id = %L where id = %L', v_t, v_b, v_row_a);
    exception
      when insufficient_privilege then v_ok := true; v_d := null;
      when others then v_ok := false; v_d := format('error อื่นที่ไม่ใช่ RLS: %s', sqlstate);
    end;
    v_res := v_res || jsonb_build_array(jsonb_build_object('n', format('A [%s] update แถวตัวเองให้ user_id = B ถูกปฏิเสธ (with check)', v_t), 'ok', v_ok, 'd', v_d));

    -- (ง) delete แถวของ B → กระทบ 0 แถว
    execute format('delete from public.%I where id = %L', v_t, v_row_b);
    get diagnostics v_n = row_count;
    v_res := v_res || jsonb_build_array(jsonb_build_object('n', format('A [%s] delete แถวของ B กระทบ 0 แถว', v_t), 'ok', v_n = 0, 'd', format('กระทบ %s แถว', v_n)));
  end loop;

  -- A เพิ่มข้อมูลของตัวเองได้ตามปกติ (กันกรณีทุกอย่าง "ถูกปฏิเสธ" เพราะตั้งค่าผิด จนเทสต์ผ่านแบบหลอก)
  v_ok := true; v_d := null;
  begin
    insert into public.categories (user_id, name, type) values (v_a, '__rls_check__ own', 'expense');
  exception when others then v_ok := false; v_d := format('error: %s', sqlstate);
  end;
  v_res := v_res || jsonb_build_array(jsonb_build_object('n', 'A insert หมวดของตัวเองได้ (ตัวควบคุมของเทสต์)', 'ok', v_ok, 'd', v_d));

  -- composite FK: A ผูกงบ/รายการกับ "หมวดของ B" ไม่ได้ (FK ไม่ผ่าน RLS จึงต้องกันด้วย composite key)
  v_ok := false; v_d := 'insert สำเร็จ (ไม่ควรสำเร็จ)';
  begin
    insert into public.budgets (user_id, category_id, amount) values (v_a, v_cat_b, 1);
  exception
    when foreign_key_violation then v_ok := true; v_d := null;
    when others then v_ok := false; v_d := format('error อื่น: %s', sqlstate);
  end;
  v_res := v_res || jsonb_build_array(jsonb_build_object('n', 'A ผูกงบกับหมวดของ B ถูกปฏิเสธ (composite FK)', 'ok', v_ok, 'd', v_d));

  v_ok := false; v_d := 'insert สำเร็จ (ไม่ควรสำเร็จ)';
  begin
    insert into public.transactions (user_id, type, amount, category_id) values (v_a, 'expense', 1, v_cat_b);
  exception
    when foreign_key_violation then v_ok := true; v_d := null;
    when others then v_ok := false; v_d := format('error อื่น: %s', sqlstate);
  end;
  v_res := v_res || jsonb_build_array(jsonb_build_object('n', 'A สร้างรายการที่ใช้หมวดของ B ถูกปฏิเสธ (composite FK)', 'ok', v_ok, 'd', v_d));

  -- ฟังก์ชัน security definer ภายใน: A เรียกสร้างหมวดให้ B ไม่ได้
  v_ok := false; v_d := 'เรียกสำเร็จ (ไม่ควรสำเร็จ)';
  begin
    perform public.seed_default_categories(v_b);
  exception
    when insufficient_privilege then v_ok := true; v_d := null;
    when others then v_ok := false; v_d := format('error อื่น: %s', sqlstate);
  end;
  v_res := v_res || jsonb_build_array(jsonb_build_object('n', 'A เรียก seed_default_categories(B) ถูกปฏิเสธ', 'ok', v_ok, 'd', v_d));

  execute 'reset role';

  -- ---------------------------------------------------------------------------
  -- 4) ในฐานะ anon (ไม่ login): อ่านและเขียนทุกตารางไม่ได้
  -- ---------------------------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claim.role', 'anon', true);
  execute 'set local role anon';

  foreach v_t in array v_tables loop
    v_row_a := (v_ids -> v_t ->> 'a')::uuid;
    v_row_b := (v_ids -> v_t ->> 'b')::uuid;

    -- อ่าน: ถูกปฏิเสธ (42501) หรืออ่านได้ 0 แถว ถือว่าผ่าน
    v_ok := true; v_d := null;
    begin
      execute format('select count(*) from public.%I', v_t) into v_n;
      v_ok := (v_n = 0); v_d := format('อ่านได้ %s แถว', v_n);
    exception
      when insufficient_privilege then v_ok := true; v_d := null;
      when others then v_ok := false; v_d := format('error อื่น: %s', sqlstate);
    end;
    v_res := v_res || jsonb_build_array(jsonb_build_object('n', format('anon [%s] อ่านไม่ได้', v_t), 'ok', v_ok, 'd', v_d));

    -- เขียน: insert ต้อง error 42501
    v_sql := case v_t
      when 'categories' then format('insert into public.categories (user_id, name, type) values (%L, %L, %L)', v_a, '__rls_check__ anon', 'expense')
      when 'transactions' then format('insert into public.transactions (user_id, type, amount) values (%L, %L, 1)', v_a, 'expense')
      when 'budgets' then format('insert into public.budgets (user_id, category_id, amount) values (%L, %L, 1)', v_a, v_cat_a)
      when 'recurring_transactions' then format('insert into public.recurring_transactions (user_id, type, amount, day_of_month) values (%L, %L, 1, 1)', v_a, 'expense')
    end;
    v_ok := false; v_d := 'insert สำเร็จ (ไม่ควรสำเร็จ)';
    begin
      execute v_sql;
    exception
      when insufficient_privilege then v_ok := true; v_d := null;
      when others then v_ok := false; v_d := format('error อื่นที่ไม่ใช่การปฏิเสธสิทธิ์: %s', sqlstate);
    end;
    v_res := v_res || jsonb_build_array(jsonb_build_object('n', format('anon [%s] insert ไม่ได้', v_t), 'ok', v_ok, 'd', v_d));

    -- update / delete: error 42501 หรือกระทบ 0 แถว
    v_ok := true; v_d := null;
    begin
      execute format('update public.%I set created_at = now() where id = %L', v_t, v_row_a);
      get diagnostics v_n = row_count;
      v_ok := (v_n = 0); v_d := format('กระทบ %s แถว', v_n);
    exception
      when insufficient_privilege then v_ok := true; v_d := null;
      when others then v_ok := false; v_d := format('error อื่น: %s', sqlstate);
    end;
    v_res := v_res || jsonb_build_array(jsonb_build_object('n', format('anon [%s] update ไม่ได้', v_t), 'ok', v_ok, 'd', v_d));

    v_ok := true; v_d := null;
    begin
      execute format('delete from public.%I where id = %L', v_t, v_row_a);
      get diagnostics v_n = row_count;
      v_ok := (v_n = 0); v_d := format('กระทบ %s แถว', v_n);
    exception
      when insufficient_privilege then v_ok := true; v_d := null;
      when others then v_ok := false; v_d := format('error อื่น: %s', sqlstate);
    end;
    v_res := v_res || jsonb_build_array(jsonb_build_object('n', format('anon [%s] delete ไม่ได้', v_t), 'ok', v_ok, 'd', v_d));
  end loop;

  -- delete_my_account(): anon ต้องโดน "permission denied" (ไม่ใช่ข้อความ not authenticated ของตัวฟังก์ชันเอง
  -- ซึ่งแปลว่า anon เรียกถึงตัวฟังก์ชันได้) — ตรวจจากข้อความ error
  v_ok := false; v_d := 'เรียกสำเร็จ (ไม่ควรสำเร็จ)';
  begin
    perform public.delete_my_account();
  exception
    when others then
      v_ok := (sqlerrm ilike 'permission denied%');
      v_d := format('sqlstate=%s ข้อความ=%s', sqlstate, sqlerrm);
  end;
  v_res := v_res || jsonb_build_array(jsonb_build_object('n', 'anon เรียก delete_my_account() ไม่ได้ (permission denied)', 'ok', v_ok, 'd', v_d));

  execute 'reset role';

  -- ---------------------------------------------------------------------------
  -- 5) แถวของ B ต้องไม่ถูกแตะเลยหลังการทดสอบทั้งหมด (เทียบ checksum)
  -- ---------------------------------------------------------------------------
  foreach v_t in array v_tables loop
    execute format('select md5(t::text) from public.%I t where id = %L', v_t, v_ids -> v_t ->> 'b') into v_sum;
    v_res := v_res || jsonb_build_array(jsonb_build_object('n', format('[%s] แถวของ B ไม่ถูกเปลี่ยน/ลบ', v_t), 'ok', v_sum is not distinct from (v_sums ->> v_t)));
  end loop;

  -- ---------------------------------------------------------------------------
  -- รายงานผล
  -- ---------------------------------------------------------------------------
  for v_item in select * from jsonb_array_elements(v_res) loop
    v_ok := (v_item ->> 'ok')::boolean;
    v_report := v_report
      || case when v_ok then 'PASS' else 'FAIL' end || ': ' || (v_item ->> 'n')
      || case when not v_ok and v_item ->> 'd' is not null then '  -- ' || (v_item ->> 'd') else '' end
      || E'\n';
    raise notice '%: %', case when v_ok then 'PASS' else 'FAIL' end, (v_item ->> 'n') || case when not v_ok and v_item ->> 'd' is not null then '  -- ' || (v_item ->> 'd') else '' end;
  end loop;
  raise notice 'สรุป: PASS % / FAIL %',
    (select count(*) from jsonb_array_elements(v_res) e where (e ->> 'ok')::boolean),
    (select count(*) from jsonb_array_elements(v_res) e where not (e ->> 'ok')::boolean);

  -- เก็บไว้ให้ select ด้านล่าง (local ต่อ transaction)
  perform set_config('rls_check.report', v_report, true);
end
$rls$;

-- ตารางผลลัพธ์ (FAIL ขึ้นก่อน)
select
  split_part(line, ': ', 1) as result,
  substr(line, position(': ' in line) + 2) as test
from regexp_split_to_table(current_setting('rls_check.report', true), E'\n') as line
where line <> ''
order by (line like 'FAIL%') desc, line;

rollback;
