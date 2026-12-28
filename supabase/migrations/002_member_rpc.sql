-- =====================================================================
-- Üçler Makina - 002: Mobil / çalışan (me_*) fonksiyonları
-- Tüm roller (Kurucu, Müdür, Geliştirici, Teknik Ofis, Çalışan) kullanabilir.
-- =====================================================================

-- QR içeriği: UCLERQR:<U|M|P>:<uuid>. İstemci yalnızca uuid kısmını gönderir.
create or replace function _qr_uuid(p_qr text) returns uuid
language plpgsql immutable as $$
begin
    return p_qr::uuid;
exception when others then
    raise exception 'UCLER:Geçersiz QR kod.';
end $$;

-- ---------- Makinalarım ----------
create or replace function me_list_machines(p_token text) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
declare u users;
begin
    u := _session_user(p_token);
    return coalesce((
        select jsonb_agg(jsonb_build_object(
            'id', m.id, 'name', m.name, 'area', m.area, 'added_at', um.added_at,
            'active_jobs', (select count(*) from part_operations o
                            where o.machine_id = m.id and o.worker_id = u.id and o.status = 'in_progress')
        ) order by um.added_at desc)
        from user_machines um join machines m on m.id = um.machine_id
        where um.user_id = u.id and m.is_active), '[]'::jsonb);
end $$;

-- Makina QR'ını okutarak listeye ekler.
create or replace function me_add_machine(p_token text, p_qr text) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
declare u users; m machines; v_cnt int;
begin
    u := _session_user(p_token);
    select * into m from machines where qr_token = _qr_uuid(p_qr) and deleted_at is null;
    if not found then raise exception 'UCLER:Makina bulunamadı.'; end if;
    if not m.is_active then raise exception 'UCLER:Bu makina pasif durumda.'; end if;

    insert into user_machines (user_id, machine_id) values (u.id, m.id)
    on conflict do nothing;
    get diagnostics v_cnt = row_count;

    return jsonb_build_object('id', m.id, 'name', m.name, 'area', m.area, 'already_added', v_cnt = 0);
end $$;

create or replace function me_remove_machine(p_token text, p_machine_id uuid) returns void
language plpgsql security definer
set search_path = public, extensions as $$
declare u users;
begin
    u := _session_user(p_token);
    if exists (select 1 from part_operations
               where worker_id = u.id and machine_id = p_machine_id and status = 'in_progress') then
        raise exception 'UCLER:Bu makinada devam eden işiniz var.';
    end if;
    delete from user_machines where user_id = u.id and machine_id = p_machine_id;
end $$;

-- ---------- Parçalarım ----------
-- Parça QR'ını çözer: parça, aktif işlem ve kullanıcının makinalarını tek çağrıda döner.
create or replace function me_scan_part(p_token text, p_qr text) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
declare u users; p parts; o part_operations;
begin
    u := _session_user(p_token);
    select * into p from parts where qr_token = _qr_uuid(p_qr) and deleted_at is null;
    if not found then raise exception 'UCLER:Parça bulunamadı.'; end if;
    if not p.is_active then raise exception 'UCLER:Bu parça pasif durumda.'; end if;

    select * into o from part_operations where part_id = p.id and status = 'in_progress';

    return jsonb_build_object(
        'part', jsonb_build_object('id', p.id, 'name', p.name, 'drawing_number', p.drawing_number,
            'file_count', (select count(*) from part_files f where f.part_id = p.id)),
        'active_operation', case when o.id is null then null else jsonb_build_object(
            'id', o.id, 'worker_id', o.worker_id, 'is_mine', o.worker_id = u.id,
            'worker_name', (select full_name from users where id = o.worker_id),
            'machine_id', o.machine_id,
            'machine_name', (select name from machines where id = o.machine_id),
            'started_at', o.started_at) end,
        'machines', me_list_machines(p_token));
end $$;

-- Parçaya başla / devam et (başka çalışanın işi devralınabilir).
create or replace function me_start_part(p_token text, p_part_id uuid, p_machine_id uuid) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
declare u users; o part_operations; v_action text;
begin
    u := _session_user(p_token);
    if not exists (select 1 from parts where id = p_part_id and is_active) then
        raise exception 'UCLER:Parça bulunamadı veya pasif.';
    end if;
    if not exists (select 1 from machines where id = p_machine_id and is_active) then
        raise exception 'UCLER:Makina bulunamadı veya pasif.';
    end if;
    if not exists (select 1 from user_machines where user_id = u.id and machine_id = p_machine_id) then
        raise exception 'UCLER:Bu makina "Makinalarım" listenizde yok. Önce makina QR kodunu okutun.';
    end if;

    select * into o from part_operations where part_id = p_part_id and status = 'in_progress' for update;
    if found then
        v_action := 'continue';
        update part_operations
            set worker_id = u.id, machine_id = p_machine_id, last_action = 'continue'
            where id = o.id returning * into o;
    else
        v_action := 'start';
        insert into part_operations (part_id, worker_id, machine_id)
            values (p_part_id, u.id, p_machine_id) returning * into o;
    end if;

    insert into part_operation_logs (operation_id, part_id, worker_id, machine_id, action)
        values (o.id, o.part_id, u.id, p_machine_id, v_action);

    return jsonb_build_object('operation_id', o.id, 'action', v_action);
end $$;

create or replace function me_complete_operation(p_token text, p_operation_id uuid) returns void
language plpgsql security definer
set search_path = public, extensions as $$
declare u users; o part_operations;
begin
    u := _session_user(p_token);
    select * into o from part_operations where id = p_operation_id for update;
    if not found then raise exception 'UCLER:İşlem bulunamadı.'; end if;
    if o.status = 'completed' then raise exception 'UCLER:Bu işlem zaten tamamlanmış.'; end if;
    if o.worker_id <> u.id and _role_rank(u.role) < 50 then
        raise exception 'UCLER:Bu işlem size ait değil.';
    end if;

    update part_operations set status = 'completed', completed_at = now() where id = o.id;
    insert into part_operation_logs (operation_id, part_id, worker_id, machine_id, action)
        values (o.id, o.part_id, u.id, o.machine_id, 'complete');
end $$;

-- Kullanıcının dokunduğu parçalar (aktif + tamamlanan)
create or replace function me_list_parts(p_token text, p_limit int default 100) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
declare u users;
begin
    u := _session_user(p_token);
    return coalesce((
        select jsonb_agg(x order by (x->>'updated_at') desc) from (
            select jsonb_build_object(
                'operation_id', o.id, 'part_id', p.id, 'part_name', p.name,
                'drawing_number', p.drawing_number, 'machine_id', m.id, 'machine_name', m.name,
                'file_count', (select count(*) from part_files f where f.part_id = p.id),
                'status', o.status, 'is_mine', o.worker_id = u.id,
                'started_at', o.started_at, 'updated_at', o.updated_at, 'completed_at', o.completed_at) x
            from part_operations o
            join parts p on p.id = o.part_id
            join machines m on m.id = o.machine_id
            where exists (select 1 from part_operation_logs l where l.operation_id = o.id and l.worker_id = u.id)
            order by o.updated_at desc
            limit greatest(1, least(coalesce(p_limit, 100), 500))
        ) t), '[]'::jsonb);
end $$;

-- ---------- Formlar ----------
create or replace function me_submit_overtime(
    p_token text, p_department text, p_work_date text, p_start_time text, p_end_time text)
returns void language plpgsql security definer
set search_path = public, extensions as $$
declare u users; v_dept text := btrim(coalesce(p_department, '')); d date; s time; e time;
begin
    u := _session_user(p_token);
    if v_dept = '' then raise exception 'UCLER:Bölüm boş olamaz.'; end if;
    begin
        d := p_work_date::date; s := p_start_time::time; e := p_end_time::time;
    exception when others then
        raise exception 'UCLER:Tarih veya saat biçimi geçersiz.';
    end;
    if s = e then raise exception 'UCLER:Başlangıç ve bitiş saati aynı olamaz.'; end if;
    if d > current_date + 31 then raise exception 'UCLER:Tarih çok ileride.'; end if;

    insert into overtime_forms (user_id, department, work_date, start_time, end_time)
        values (u.id, v_dept, d, s, e);
    update users set last_department = v_dept where id = u.id;
end $$;

create or replace function me_submit_leave(
    p_token text, p_department text, p_leave_date text, p_reason text)
returns void language plpgsql security definer
set search_path = public, extensions as $$
declare u users; v_dept text := btrim(coalesce(p_department, '')); v_reason text := btrim(coalesce(p_reason, '')); d date;
begin
    u := _session_user(p_token);
    if v_dept = '' then raise exception 'UCLER:Bölüm boş olamaz.'; end if;
    if v_reason = '' then raise exception 'UCLER:İzin nedeni boş olamaz.'; end if;
    begin d := p_leave_date::date;
    exception when others then raise exception 'UCLER:Tarih biçimi geçersiz.'; end;

    insert into leave_forms (user_id, department, leave_date, reason) values (u.id, v_dept, d, v_reason);
    update users set last_department = v_dept where id = u.id;
end $$;

create or replace function me_submit_status(
    p_token text, p_department text, p_reason text, p_description text default '')
returns void language plpgsql security definer
set search_path = public, extensions as $$
declare u users; v_dept text := btrim(coalesce(p_department, '')); r status_reason;
begin
    u := _session_user(p_token);
    if v_dept = '' then raise exception 'UCLER:Bölüm boş olamaz.'; end if;
    begin r := p_reason::status_reason;
    exception when others then raise exception 'UCLER:Geçersiz sebep.'; end;

    insert into status_reports (user_id, department, reason, description)
        values (u.id, v_dept, r, btrim(coalesce(p_description, '')));
    update users set last_department = v_dept where id = u.id;
end $$;

create or replace function me_submit_purchase(
    p_token text, p_product_name text, p_quantity int, p_reason text)
returns void language plpgsql security definer
set search_path = public, extensions as $$
declare u users; v_name text := btrim(coalesce(p_product_name, '')); v_reason text := btrim(coalesce(p_reason, ''));
begin
    u := _session_user(p_token);
    if v_name = '' then raise exception 'UCLER:Ürün adı boş olamaz.'; end if;
    if p_quantity is null or p_quantity < 1 or p_quantity > 1000000 then
        raise exception 'UCLER:Adet 1 ile 1.000.000 arasında olmalı.';
    end if;
    if v_reason = '' then raise exception 'UCLER:Neden alınması gerektiğini yazın.'; end if;

    insert into purchase_forms (user_id, product_name, quantity, reason) values (u.id, v_name, p_quantity, v_reason);
end $$;

-- Kullanıcının kendi gönderdiği formlar (üç tür birleşik)
create or replace function me_list_forms(p_token text, p_limit int default 30) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
declare u users;
begin
    u := _session_user(p_token);
    return coalesce((
        select jsonb_agg(x order by (x->>'created_at') desc) from (
            select * from (
                select jsonb_build_object('type', 'overtime', 'id', id, 'department', department,
                    'date', work_date, 'start_time', to_char(start_time, 'HH24:MI'),
                    'end_time', to_char(end_time, 'HH24:MI'), 'hours', _hours(start_time, end_time),
                    'status', status, 'review_note', review_note, 'created_at', created_at) x
                from overtime_forms where user_id = u.id
                union all
                select jsonb_build_object('type', 'leave', 'id', id, 'department', department,
                    'date', leave_date, 'reason', reason,
                    'status', status, 'review_note', review_note, 'created_at', created_at)
                from leave_forms where user_id = u.id
                union all
                select jsonb_build_object('type', 'status', 'id', id, 'department', department,
                    'reason', reason, 'description', description,
                    'status', status, 'created_at', created_at)
                from status_reports where user_id = u.id
                union all
                select jsonb_build_object('type', 'purchase', 'id', id,
                    'product_name', product_name, 'quantity', quantity, 'reason', reason,
                    'status', status, 'review_note', review_note, 'created_at', created_at)
                from purchase_forms where user_id = u.id
            ) a
            order by (x->>'created_at') desc
            limit greatest(1, least(coalesce(p_limit, 30), 200))
        ) t), '[]'::jsonb);
end $$;

-- ---------- Ana sayfa (mobil dashboard) ----------
create or replace function me_dashboard(p_token text) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
declare u users;
begin
    u := _session_user(p_token);
    return jsonb_build_object(
        'user', _user_json(u) || jsonb_build_object('last_department', u.last_department),
        'machine_count', (select count(*) from user_machines um join machines m on m.id = um.machine_id
                          where um.user_id = u.id and m.is_active),
        'active_jobs', coalesce((
            select jsonb_agg(jsonb_build_object(
                'operation_id', o.id, 'part_name', p.name, 'drawing_number', p.drawing_number,
                'machine_name', m.name, 'started_at', o.started_at, 'updated_at', o.updated_at)
                order by o.updated_at desc)
            from part_operations o
            join parts p on p.id = o.part_id
            join machines m on m.id = o.machine_id
            where o.worker_id = u.id and o.status = 'in_progress'), '[]'::jsonb),
        'completed_this_week', (
            select count(*) from part_operation_logs
            where worker_id = u.id and action = 'complete'
              and _d(created_at) >= date_trunc('week', now() at time zone 'Europe/Istanbul')::date),
        'pending_forms', (
            (select count(*) from overtime_forms where user_id = u.id and status = 'pending') +
            (select count(*) from leave_forms where user_id = u.id and status = 'pending') +
            (select count(*) from purchase_forms where user_id = u.id and status = 'pending')),
        'recent_forms', me_list_forms(p_token, 5));
end $$;
