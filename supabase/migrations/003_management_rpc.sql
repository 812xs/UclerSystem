-- =====================================================================
-- Üçler Makina - 003: Yönetim (mgmt_*) ve cihaz (device_*) fonksiyonları
--
-- Yetki seviyeleri (_role_rank):
--   Kurucu = Geliştirici = Teknik Ofis 100 (tam yetki) · Müdür 70 · Çalışan 10
--   >= 50  : masaüstü paneli, makina/parça/form/rapor/çalışan yönetimi
--   >= 70  : "Yetkili Yönetimi" (çalışan dışı roller) ve tüm cihazları görme
--   Tam yetkililer herkesi; diğerleri yalnızca KENDİSİNDEN DÜŞÜK rütbeyi yönetebilir.
-- =====================================================================

-- ---------- Kullanıcılar (Çalışan / Yetkili Yönetimi) ----------
-- p_scope: 'worker' (yalnız çalışanlar) | 'staff' (çalışan dışı roller)
create or replace function mgmt_list_users(p_token text, p_scope text default 'worker') returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
declare c users;
begin
    c := _require_mgmt(p_token, case when p_scope = 'staff' then 70 else 50 end);
    return coalesce((
        select jsonb_agg(_user_json(x) order by x.created_at desc)
        from users x
        where x.deleted_at is null
          and ((p_scope = 'staff' and x.role <> 'worker')
            or (p_scope <> 'staff' and x.role = 'worker'))), '[]'::jsonb);
end $$;

create or replace function mgmt_create_user(
    p_token text, p_full_name text, p_password text, p_role text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare c users; r user_role; n users;
        v_name text := btrim(coalesce(p_full_name, ''));
begin
    c := _require_mgmt(p_token, 50);
    begin r := p_role::user_role;
    exception when others then raise exception 'UCLER:Geçersiz rol.'; end;

    if r <> 'worker' and _role_rank(c.role) < 70 then
        raise exception 'UCLER:Yetkili hesabı oluşturma yetkiniz yok.';
    end if;
    if not _can_manage(c.role, r) then
        raise exception 'UCLER:Kendi rolünüzle aynı veya daha yüksek rolde kullanıcı oluşturamazsınız.';
    end if;
    if v_name = '' then raise exception 'UCLER:Ad soyad boş olamaz.'; end if;
    if length(coalesce(p_password, '')) < 6 then
        raise exception 'UCLER:Şifre en az 6 karakter olmalıdır.';
    end if;
    if _pw_taken(p_password) then
        raise exception 'UCLER:Bu şifre başka bir kullanıcıda kullanılıyor. Farklı bir şifre seçin.';
    end if;

    insert into users (full_name, password_hash, role)
    values (v_name, crypt(p_password, gen_salt('bf', 8)), r)
    returning * into n;
    return _user_json(n);
end $$;

-- Ad, rol, aktiflik ve (opsiyonel) yeni şifre. QR kodu asla değişmez.
create or replace function mgmt_update_user(
    p_token text, p_user_id uuid, p_full_name text, p_role text, p_is_active boolean,
    p_new_password text default null)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare c users; t users; r user_role; v_name text := btrim(coalesce(p_full_name, '')); v_old_role user_role;
begin
    c := _require_mgmt(p_token, 50);
    select * into t from users where id = p_user_id and deleted_at is null for update;
    if not found then raise exception 'UCLER:Kullanıcı bulunamadı.'; end if;
    -- Kişi kendi hesabında da işlem yapabilir.
    v_old_role := t.role;
    if t.id <> c.id and not _can_manage(c.role, t.role) then
        raise exception 'UCLER:Bu kullanıcıyı düzenleme yetkiniz yok.';
    end if;
    begin r := coalesce(p_role, t.role::text)::user_role;
    exception when others then raise exception 'UCLER:Geçersiz rol.'; end;
    if t.id <> c.id and (t.role <> 'worker' or r <> 'worker') and _role_rank(c.role) < 70 then
        raise exception 'UCLER:Yetkili hesaplarını düzenleme yetkiniz yok.';
    end if;
    if (t.id <> c.id and not _can_manage(c.role, r))
       or (t.id = c.id and _role_rank(r) > _role_rank(c.role)) then
        raise exception 'UCLER:Kendi rolünüzle aynı veya daha yüksek bir rol atayamazsınız.';
    end if;
    if v_name = '' then raise exception 'UCLER:Ad soyad boş olamaz.'; end if;
    if coalesce(p_new_password, '') <> '' then
        if length(p_new_password) < 6 then
            raise exception 'UCLER:Şifre en az 6 karakter olmalıdır.';
        end if;
        if _pw_taken(p_new_password, t.id) then
            raise exception 'UCLER:Bu şifre başka bir kullanıcıda kullanılıyor. Farklı bir şifre seçin.';
        end if;
    end if;

    if _role_rank(r) < 100 or not coalesce(p_is_active, t.is_active) then
        perform _keep_one_admin(t);
    end if;

    update users set
        full_name = v_name,
        role = r,
        is_active = coalesce(p_is_active, t.is_active),
        password_hash = case when coalesce(p_new_password, '') = '' then t.password_hash
            else crypt(p_new_password, gen_salt('bf', 8)) end
    where id = t.id returning * into t;

    if not coalesce(p_is_active, true) or coalesce(p_new_password, '') <> ''
       or r <> v_old_role then
        delete from app_sessions where user_id = t.id;
    end if;
    return _user_json(t);
end $$;

-- Sistemde en az bir aktif tam yetkili kalmalı.
create or replace function _keep_one_admin(t users) returns void
language plpgsql security definer
set search_path = public, extensions as $$
begin
    if _role_rank(t.role) >= 100 and t.is_active and not exists (
        select 1 from users u where u.id <> t.id and u.is_active and u.deleted_at is null and _role_rank(u.role) >= 100) then
        raise exception 'UCLER:Sistemdeki son tam yetkili hesap silinemez veya yetkisi alınamaz. Önce başka bir yetkili ekleyin.';
    end if;
end $$;

-- Hesabı siler: tüm oturumlar ve yetkili cihazlar kapanır, şifre boşa çıkar, listeden kalkar.
create or replace function mgmt_delete_user(p_token text, p_user_id uuid)
returns void language plpgsql security definer
set search_path = public, extensions as $$
declare c users; t users;
begin
    c := _require_mgmt(p_token, 50);
    select * into t from users where id = p_user_id and deleted_at is null for update;
    if not found then raise exception 'UCLER:Kullanıcı bulunamadı.'; end if;
    if t.id <> c.id then
        if not _can_manage(c.role, t.role) or (t.role <> 'worker' and _role_rank(c.role) < 70) then
            raise exception 'UCLER:Bu kullanıcıyı silme yetkiniz yok.';
        end if;
    end if;
    perform _delete_user(t);
end $$;

create or replace function _delete_user(t users)
returns void language plpgsql security definer
set search_path = public, extensions as $$
begin
    perform _keep_one_admin(t);
    update users set is_active = false, deleted_at = now(),
        password_hash = crypt(gen_random_uuid()::text, gen_salt('bf', 8))
        where id = t.id;
    delete from app_sessions where user_id = t.id;
    update authorized_devices set revoked_at = now() where owner_id = t.id and revoked_at is null;
end $$;

-- Her kullanıcı kendi hesabını silebilir (App Store kuralı).
create or replace function me_delete_account(p_token text)
returns void language plpgsql security definer
set search_path = public, extensions as $$
begin
    perform _delete_user(_session_user(p_token));
end $$;

-- ---------- Makinalar ----------
create or replace function _machine_json(m machines) returns jsonb
language sql immutable as $$
    select jsonb_build_object('id', m.id, 'name', m.name, 'area', m.area, 'is_active', m.is_active,
        'qr_value', 'UCLERQR:M:' || m.qr_token, 'created_at', m.created_at);
$$;

create or replace function mgmt_list_machines(p_token text) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
begin
    perform _require_mgmt(p_token, 50);
    return coalesce((
        select jsonb_agg(_machine_json(m) || jsonb_build_object(
            'active_jobs', (select count(*) from part_operations o
                            where o.machine_id = m.id and o.status = 'in_progress'),
            'user_count', (select count(*) from user_machines um where um.machine_id = m.id))
            order by m.created_at desc)
        from machines m where m.deleted_at is null), '[]'::jsonb);
end $$;

create or replace function mgmt_create_machine(p_token text, p_name text, p_area text default null)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare m machines; v_name text := btrim(coalesce(p_name, '')); v_area text := nullif(btrim(coalesce(p_area, '')), '');
begin
    perform _require_mgmt(p_token, 50);
    if v_name = '' then raise exception 'UCLER:Makina adı boş olamaz.'; end if;
    if exists (select 1 from machines where lower(name) = lower(v_name) and deleted_at is null) then
        raise exception 'UCLER:Bu isimde bir makina zaten var.';
    end if;
    insert into machines (name, area) values (v_name, v_area) returning * into m;
    return _machine_json(m);
end $$;

create or replace function mgmt_update_machine(
    p_token text, p_machine_id uuid, p_name text, p_area text, p_is_active boolean)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare m machines; v_name text := btrim(coalesce(p_name, '')); v_area text := nullif(btrim(coalesce(p_area, '')), '');
begin
    perform _require_mgmt(p_token, 50);
    if v_name = '' then raise exception 'UCLER:Makina adı boş olamaz.'; end if;
    if exists (select 1 from machines where lower(name) = lower(v_name) and id <> p_machine_id and deleted_at is null) then
        raise exception 'UCLER:Bu isimde bir makina zaten var.';
    end if;
    update machines set name = v_name, area = v_area, is_active = coalesce(p_is_active, is_active)
        where id = p_machine_id and deleted_at is null returning * into m;
    if not found then raise exception 'UCLER:Makina bulunamadı.'; end if;
    return _machine_json(m);
end $$;

-- Silme: kayıt listelerden kalkar, QR kodu geçersiz olur; iş geçmişi ve raporlar korunur.
create or replace function mgmt_delete_machine(p_token text, p_machine_id uuid)
returns void language plpgsql security definer
set search_path = public, extensions as $$
begin
    perform _require_mgmt(p_token, 50);
    perform 1 from machines where id = p_machine_id and deleted_at is null for update;
    if not found then raise exception 'UCLER:Makina bulunamadı.'; end if;
    if exists (select 1 from part_operations where machine_id = p_machine_id and status = 'in_progress') then
        raise exception 'UCLER:Bu makinada devam eden iş var. İş tamamlanınca silebilirsiniz.';
    end if;
    update machines set is_active = false, deleted_at = now() where id = p_machine_id;
    delete from user_machines where machine_id = p_machine_id;
end $$;

-- ---------- Parçalar ----------
create or replace function _part_json(p parts) returns jsonb
language sql immutable as $$
    select jsonb_build_object('id', p.id, 'name', p.name, 'drawing_number', p.drawing_number,
        'is_active', p.is_active, 'qr_value', 'UCLERQR:P:' || p.qr_token, 'created_at', p.created_at);
$$;

create or replace function mgmt_list_parts(p_token text) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
begin
    perform _require_mgmt(p_token, 50);
    return coalesce((
        select jsonb_agg(_part_json(p) || jsonb_build_object(
            'in_progress', exists (select 1 from part_operations o where o.part_id = p.id and o.status = 'in_progress'),
            'completed_count', (select count(*) from part_operations o where o.part_id = p.id and o.status = 'completed'),
            'file_count', (select count(*) from part_files f where f.part_id = p.id))
            order by p.created_at desc)
        from parts p where p.deleted_at is null), '[]'::jsonb);
end $$;

create or replace function mgmt_create_part(p_token text, p_name text, p_drawing_number text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare p parts; v_name text := btrim(coalesce(p_name, '')); v_no text := btrim(coalesce(p_drawing_number, ''));
begin
    perform _require_mgmt(p_token, 50);
    if v_name = '' then raise exception 'UCLER:Parça adı boş olamaz.'; end if;
    if v_no = '' then raise exception 'UCLER:Parça resim numarası boş olamaz.'; end if;
    insert into parts (name, drawing_number) values (v_name, v_no) returning * into p;
    return _part_json(p);
end $$;

create or replace function mgmt_update_part(
    p_token text, p_part_id uuid, p_name text, p_drawing_number text, p_is_active boolean)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare p parts; v_name text := btrim(coalesce(p_name, '')); v_no text := btrim(coalesce(p_drawing_number, ''));
begin
    perform _require_mgmt(p_token, 50);
    if v_name = '' or v_no = '' then raise exception 'UCLER:Parça adı ve resim numarası gerekli.'; end if;
    update parts set name = v_name, drawing_number = v_no, is_active = coalesce(p_is_active, is_active)
        where id = p_part_id and deleted_at is null returning * into p;
    if not found then raise exception 'UCLER:Parça bulunamadı.'; end if;
    return _part_json(p);
end $$;

create or replace function mgmt_delete_part(p_token text, p_part_id uuid)
returns void language plpgsql security definer
set search_path = public, extensions as $$
begin
    perform _require_mgmt(p_token, 50);
    perform 1 from parts where id = p_part_id and deleted_at is null for update;
    if not found then raise exception 'UCLER:Parça bulunamadı.'; end if;
    if exists (select 1 from part_operations where part_id = p_part_id and status = 'in_progress') then
        raise exception 'UCLER:Bu parçada devam eden iş var. İş tamamlanınca silebilirsiniz.';
    end if;
    update parts set is_active = false, deleted_at = now() where id = p_part_id;
    delete from part_files where part_id = p_part_id;
end $$;

-- ---------- Üretim takibi ----------
create or replace function mgmt_active_operations(p_token text) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
begin
    perform _require_mgmt(p_token, 50);
    return coalesce((
        select jsonb_agg(jsonb_build_object(
            'id', o.id, 'part_id', o.part_id, 'part_name', p.name, 'drawing_number', p.drawing_number,
            'worker_name', u.full_name, 'machine_name', m.name, 'machine_area', m.area,
            'last_action', o.last_action, 'started_at', o.started_at, 'updated_at', o.updated_at)
            order by o.updated_at desc)
        from part_operations o
        join parts p on p.id = o.part_id
        join users u on u.id = o.worker_id
        join machines m on m.id = o.machine_id
        where o.status = 'in_progress'), '[]'::jsonb);
end $$;

create or replace function mgmt_completed_operations(p_token text, p_limit int default 200) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
begin
    perform _require_mgmt(p_token, 50);
    return coalesce((
        select jsonb_agg(x order by (x->>'completed_at') desc) from (
            select jsonb_build_object(
                'id', o.id, 'part_id', o.part_id, 'part_name', p.name, 'drawing_number', p.drawing_number,
                'worker_name', u.full_name, 'machine_name', m.name,
                'started_at', o.started_at, 'completed_at', o.completed_at,
                'duration_minutes', round(extract(epoch from (o.completed_at - o.started_at)) / 60.0)) x
            from part_operations o
            join parts p on p.id = o.part_id
            join users u on u.id = o.worker_id
            join machines m on m.id = o.machine_id
            where o.status = 'completed'
            order by o.completed_at desc
            limit greatest(1, least(coalesce(p_limit, 200), 1000))
        ) t), '[]'::jsonb);
end $$;

-- Parçanın tüm geçmişi (hangi çalışan, hangi makinada, ne zaman)
create or replace function mgmt_part_route(p_token text, p_part_id uuid) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
begin
    perform _require_mgmt(p_token, 50);
    return coalesce((
        select jsonb_agg(jsonb_build_object(
            'id', l.id, 'action', l.action, 'worker_name', u.full_name,
            'machine_name', m.name, 'created_at', l.created_at) order by l.created_at)
        from part_operation_logs l
        join users u on u.id = l.worker_id
        join machines m on m.id = l.machine_id
        where l.part_id = p_part_id), '[]'::jsonb);
end $$;

-- ---------- Formlar ----------
-- p_type: overtime | leave | status | purchase ; p_status: pending/approved/rejected (status için open/resolved)
create or replace function mgmt_list_forms(
    p_token text, p_type text, p_status text default null,
    p_from date default null, p_to date default null, p_limit int default 300)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare v_lim int := greatest(1, least(coalesce(p_limit, 300), 1000));
begin
    perform _require_mgmt(p_token, 50);
    if p_type = 'overtime' then
        return coalesce((select jsonb_agg(x order by (x->>'created_at') desc) from (
            select jsonb_build_object('id', f.id, 'user_name', u.full_name,
                'department', f.department, 'date', f.work_date,
                'start_time', to_char(f.start_time, 'HH24:MI'), 'end_time', to_char(f.end_time, 'HH24:MI'),
                'hours', _hours(f.start_time, f.end_time), 'status', f.status,
                'review_note', f.review_note, 'created_at', f.created_at) x
            from overtime_forms f join users u on u.id = f.user_id
            where (p_status is null or f.status::text = p_status)
              and (p_from is null or f.work_date >= p_from) and (p_to is null or f.work_date <= p_to)
            order by f.created_at desc limit v_lim) t), '[]'::jsonb);
    elsif p_type = 'leave' then
        return coalesce((select jsonb_agg(x order by (x->>'created_at') desc) from (
            select jsonb_build_object('id', f.id, 'user_name', u.full_name,
                'department', f.department, 'date', f.leave_date, 'reason', f.reason,
                'status', f.status, 'review_note', f.review_note, 'created_at', f.created_at) x
            from leave_forms f join users u on u.id = f.user_id
            where (p_status is null or f.status::text = p_status)
              and (p_from is null or f.leave_date >= p_from) and (p_to is null or f.leave_date <= p_to)
            order by f.created_at desc limit v_lim) t), '[]'::jsonb);
    elsif p_type = 'status' then
        return coalesce((select jsonb_agg(x order by (x->>'created_at') desc) from (
            select jsonb_build_object('id', f.id, 'user_name', u.full_name,
                'department', f.department, 'reason', f.reason, 'description', f.description,
                'status', f.status, 'created_at', f.created_at) x
            from status_reports f join users u on u.id = f.user_id
            where (p_status is null or f.status = p_status)
              and (p_from is null or _d(f.created_at) >= p_from) and (p_to is null or _d(f.created_at) <= p_to)
            order by f.created_at desc limit v_lim) t), '[]'::jsonb);
    elsif p_type = 'purchase' then
        return coalesce((select jsonb_agg(x order by (x->>'created_at') desc) from (
            select jsonb_build_object('id', f.id, 'user_name', u.full_name,
                'product_name', f.product_name, 'quantity', f.quantity, 'reason', f.reason,
                'status', f.status, 'review_note', f.review_note, 'created_at', f.created_at) x
            from purchase_forms f join users u on u.id = f.user_id
            where (p_status is null or f.status::text = p_status)
              and (p_from is null or _d(f.created_at) >= p_from) and (p_to is null or _d(f.created_at) <= p_to)
            order by f.created_at desc limit v_lim) t), '[]'::jsonb);
    end if;
    raise exception 'UCLER:Geçersiz form türü.';
end $$;

-- Onay / red (mesai, izin) veya çözüldü (durum bildirimi)
-- p_decision: approved | rejected | pending  /  resolved | open
create or replace function mgmt_review_form(
    p_token text, p_type text, p_id uuid, p_decision text, p_note text default null)
returns void language plpgsql security definer
set search_path = public, extensions as $$
declare c users; v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
    c := _require_mgmt(p_token, 50);
    if p_type in ('overtime', 'leave', 'purchase') then
        if p_decision not in ('approved', 'rejected', 'pending') then
            raise exception 'UCLER:Geçersiz karar.';
        end if;
        if p_type = 'overtime' then
            update overtime_forms set status = p_decision::form_status, reviewed_by = c.id,
                reviewed_at = now(), review_note = v_note where id = p_id;
        elsif p_type = 'purchase' then
            update purchase_forms set status = p_decision::form_status, reviewed_by = c.id,
                reviewed_at = now(), review_note = v_note where id = p_id;
        else
            update leave_forms set status = p_decision::form_status, reviewed_by = c.id,
                reviewed_at = now(), review_note = v_note where id = p_id;
        end if;
    elsif p_type = 'status' then
        if p_decision not in ('resolved', 'open') then
            raise exception 'UCLER:Geçersiz karar.';
        end if;
        update status_reports set status = p_decision,
            resolved_by = case when p_decision = 'resolved' then c.id end,
            resolved_at = case when p_decision = 'resolved' then now() end
            where id = p_id;
    else
        raise exception 'UCLER:Geçersiz form türü.';
    end if;
    if not found then raise exception 'UCLER:Form bulunamadı.'; end if;
end $$;

-- ---------- Dashboard ----------
create or replace function mgmt_dashboard(p_token text) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
declare v_today date := _d(now());
begin
    perform _require_mgmt(p_token, 50);
    return jsonb_build_object(
        'counts', jsonb_build_object(
            'workers',  (select count(*) from users where role = 'worker' and is_active),
            'staff',    (select count(*) from users where role <> 'worker' and is_active),
            'machines', (select count(*) from machines where is_active),
            'parts',    (select count(*) from parts where is_active),
            'active_operations', (select count(*) from part_operations where status = 'in_progress'),
            'completed_today', (select count(*) from part_operation_logs where action = 'complete' and _d(created_at) = v_today),
            'pending_overtime', (select count(*) from overtime_forms where status = 'pending'),
            'pending_leave',    (select count(*) from leave_forms where status = 'pending'),
            'open_status',      (select count(*) from status_reports where status = 'open'),
            'pending_purchase', (select count(*) from purchase_forms where status = 'pending')),
        'last_7_days', coalesce((
            select jsonb_agg(jsonb_build_object('date', d::date,
                'started',   (select count(*) from part_operation_logs l where l.action = 'start' and _d(l.created_at) = d::date),
                'completed', (select count(*) from part_operation_logs l where l.action = 'complete' and _d(l.created_at) = d::date))
                order by d)
            from generate_series(v_today - 6, v_today, interval '1 day') d), '[]'::jsonb),
        'recent_activity', coalesce((
            select jsonb_agg(x order by (x->>'created_at') desc) from (
                select jsonb_build_object('action', l.action, 'worker_name', u.full_name,
                    'part_name', p.name, 'machine_name', m.name, 'created_at', l.created_at) x
                from part_operation_logs l
                join users u on u.id = l.worker_id
                join parts p on p.id = l.part_id
                join machines m on m.id = l.machine_id
                order by l.created_at desc limit 10) t), '[]'::jsonb),
        'open_status_reports', coalesce((
            select jsonb_agg(x order by (x->>'created_at') desc) from (
                select jsonb_build_object('id', s.id, 'user_name', u.full_name, 'department', s.department,
                    'reason', s.reason, 'created_at', s.created_at) x
                from status_reports s join users u on u.id = s.user_id
                where s.status = 'open' order by s.created_at desc limit 5) t), '[]'::jsonb));
end $$;

-- ---------- Haftalık / Aylık raporlar ----------
-- Masaüstü: haftalık = Pazartesi..Pazar, aylık = ayın ilk..son günü olarak çağırır.
create or replace function mgmt_report(p_token text, p_from date, p_to date) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
begin
    perform _require_mgmt(p_token, 50);
    if p_from is null or p_to is null or p_to < p_from then
        raise exception 'UCLER:Tarih aralığı geçersiz.';
    end if;
    if p_to - p_from > 370 then raise exception 'UCLER:En fazla 1 yıllık rapor alınabilir.'; end if;

    return jsonb_build_object(
        'from', p_from, 'to', p_to,
        'totals', jsonb_build_object(
            'ops_started',   (select count(*) from part_operation_logs where action = 'start' and _d(created_at) between p_from and p_to),
            'ops_completed', (select count(*) from part_operation_logs where action = 'complete' and _d(created_at) between p_from and p_to),
            'overtime_hours', coalesce((select sum(_hours(start_time, end_time)) from overtime_forms
                where status <> 'rejected' and work_date between p_from and p_to), 0),
            'overtime_count', (select count(*) from overtime_forms where status <> 'rejected' and work_date between p_from and p_to),
            'leave_count',    (select count(*) from leave_forms where status <> 'rejected' and leave_date between p_from and p_to),
            'status_count',   (select count(*) from status_reports where _d(created_at) between p_from and p_to),
            'purchase_count', (select count(*) from purchase_forms where status <> 'rejected' and _d(created_at) between p_from and p_to)),
        'by_day', coalesce((
            select jsonb_agg(jsonb_build_object('date', d::date,
                'started',   (select count(*) from part_operation_logs l where l.action = 'start' and _d(l.created_at) = d::date),
                'completed', (select count(*) from part_operation_logs l where l.action = 'complete' and _d(l.created_at) = d::date))
                order by d)
            from generate_series(p_from, p_to, interval '1 day') d), '[]'::jsonb),
        'by_worker', coalesce((
            select jsonb_agg(x order by x->>'full_name') from (
                select jsonb_build_object('user_id', u.id, 'full_name', u.full_name, 'role', u.role,
                    'ops_started',   coalesce(s.st, 0), 'ops_completed', coalesce(s.co, 0),
                    'overtime_hours', coalesce(o.h, 0), 'leave_count', coalesce(lv.c, 0),
                    'status_count', coalesce(sr.c, 0), 'purchase_count', coalesce(pf.c, 0)) x
                from users u
                left join (select worker_id,
                               count(*) filter (where action = 'start') st,
                               count(*) filter (where action = 'complete') co
                           from part_operation_logs where _d(created_at) between p_from and p_to
                           group by worker_id) s on s.worker_id = u.id
                left join (select user_id, sum(_hours(start_time, end_time)) h from overtime_forms
                           where status <> 'rejected' and work_date between p_from and p_to
                           group by user_id) o on o.user_id = u.id
                left join (select user_id, count(*) c from leave_forms
                           where status <> 'rejected' and leave_date between p_from and p_to
                           group by user_id) lv on lv.user_id = u.id
                left join (select user_id, count(*) c from status_reports
                           where _d(created_at) between p_from and p_to
                           group by user_id) sr on sr.user_id = u.id
                left join (select user_id, count(*) c from purchase_forms
                           where status <> 'rejected' and _d(created_at) between p_from and p_to
                           group by user_id) pf on pf.user_id = u.id
                where u.is_active and (u.role = 'worker'
                      or coalesce(s.st, 0) + coalesce(s.co, 0) + coalesce(o.h, 0) + coalesce(lv.c, 0) + coalesce(sr.c, 0) + coalesce(pf.c, 0) > 0)
            ) t), '[]'::jsonb),
        'by_machine', coalesce((
            select jsonb_agg(x order by (x->>'ops_started')::int desc, x->>'name') from (
                select jsonb_build_object('machine_id', m.id, 'name', m.name, 'area', m.area,
                    'ops_started',   count(*) filter (where l.action = 'start'),
                    'ops_completed', count(*) filter (where l.action = 'complete')) x
                from machines m
                join part_operation_logs l on l.machine_id = m.id and _d(l.created_at) between p_from and p_to
                group by m.id, m.name, m.area) t), '[]'::jsonb),
        'status_by_reason', coalesce((
            select jsonb_agg(jsonb_build_object('reason', reason, 'count', c) order by c desc)
            from (select reason, count(*) c from status_reports
                  where _d(created_at) between p_from and p_to group by reason) t), '[]'::jsonb));
end $$;

-- ---------- Masaüstü cihaz yetkilendirme ----------
-- QR içeriği (masaüstü üretir): UCLERQR:D:<platform>:<cihaz-adı>:<64 hex eşleşme kodu>
-- Mobil uygulamadan (Teknik Ofis ve üstü) okutulur.
create or replace function device_authorize(p_token text, p_qr text) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
declare c users; v_parts text[]; v_code text; d authorized_devices;
begin
    c := _require_rank(p_token, 50);
    v_parts := string_to_array(btrim(coalesce(p_qr, '')), ':');
    if array_length(v_parts, 1) <> 5 or v_parts[1] <> 'UCLERQR' or v_parts[2] <> 'D' then
        raise exception 'UCLER:Geçersiz QR. Masaüstü giriş ekranındaki QR kodu okutun.';
    end if;
    v_code := v_parts[5];
    if v_code !~ '^[0-9a-f]{64}$' then
        raise exception 'UCLER:Geçersiz QR. Masaüstü giriş ekranındaki QR kodu okutun.';
    end if;
    if exists (select 1 from authorized_devices where pair_hash = _sha(v_code)) then
        raise exception 'UCLER:Bu cihaz zaten yetkilendirilmiş. Masaüstündeki QR kodu yenileyin.';
    end if;
    insert into authorized_devices (owner_id, platform, label, pair_hash)
        values (c.id, left(v_parts[3], 20), left(v_parts[4], 60), _sha(v_code))
        returning * into d;
    return jsonb_build_object('id', d.id, 'platform', d.platform, 'label', d.label);
end $$;

create or replace function device_list(p_token text) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
declare c users;
begin
    c := _require_rank(p_token, 50);
    return coalesce((
        select jsonb_agg(jsonb_build_object(
            'id', d.id, 'platform', d.platform, 'label', d.label, 'owner_name', u.full_name,
            'is_mine', d.owner_id = c.id, 'authorized_at', d.authorized_at,
            'last_login_at', d.last_login_at, 'activated', d.secret_hash is not null)
            order by d.authorized_at desc)
        from authorized_devices d join users u on u.id = d.owner_id
        where d.revoked_at is null and (d.owner_id = c.id or _role_rank(c.role) >= 70)), '[]'::jsonb);
end $$;

create or replace function device_remove(p_token text, p_device_id uuid) returns void
language plpgsql security definer
set search_path = public, extensions as $$
declare c users;
begin
    c := _require_rank(p_token, 50);
    update authorized_devices set revoked_at = now()
        where id = p_device_id and revoked_at is null
          and (owner_id = c.id or _role_rank(c.role) >= 70);
    if not found then raise exception 'UCLER:Cihaz bulunamadı.'; end if;
    delete from app_sessions where device_id = p_device_id;
end $$;

-- Masaüstü yoklaması (oturum gerekmez).
--   Mobil yetkilendirmeden önce : {ok:false, pending:true}
--   İlk başarılı yoklama        : oturum + bir kerelik device_secret döner
--   Sonraki girişler            : p_secret zorunlu (cihazda saklanır)
create or replace function desktop_login_with_device(p_pair_code text, p_secret text default null)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare d authorized_devices; u users; v_secret text;
begin
    select * into d from authorized_devices
        where pair_hash = _sha(p_pair_code) and revoked_at is null;
    if not found then
        return jsonb_build_object('ok', false, 'pending', true);
    end if;

    select * into u from users where id = d.owner_id and is_active;
    if not found or not _is_desktop_role(u.role) then
        return jsonb_build_object('ok', false, 'error', 'Cihaz sahibinin masaüstü yetkisi yok.');
    end if;

    if d.secret_hash is null then
        if d.authorized_at < now() - interval '10 minutes' then
            update authorized_devices set revoked_at = now() where id = d.id;
            return jsonb_build_object('ok', false, 'pending', true);
        end if;
        v_secret := encode(gen_random_bytes(32), 'hex');
        update authorized_devices set secret_hash = _sha(v_secret), last_login_at = now() where id = d.id;
    else
        if coalesce(p_secret, '') = '' or d.secret_hash <> _sha(p_secret) then
            return jsonb_build_object('ok', false, 'error', 'Cihaz doğrulanamadı. QR ile yeniden yetkilendirin.');
        end if;
        update authorized_devices set last_login_at = now() where id = d.id;
    end if;

    return jsonb_build_object('ok', true,
        'token', _create_session(u.id, 'desktop', d.id),
        'user', _user_json(u),
        'device_secret', v_secret);
end $$;
