-- =====================================================================
-- 002 - Güvenli erişim katmanı
--
-- Neden: Uygulamadaki "anon" anahtarı APK içine gömülüdür, herkes çıkarabilir.
-- Tablolar bu anahtarla doğrudan okunabilirse şifre hash'leri ve tüm QR
-- kodları sızar. Bu yüzden:
--   * anon/authenticated rollerinin tablolara HİÇBİR erişimi yoktur,
--   * uygulama yalnızca aşağıdaki fonksiyonları (RPC) çağırabilir,
--   * her fonksiyon oturum anahtarını ve rolü sunucuda doğrular.
-- Şifreler bcrypt ile (salt'lı) saklanır, istemcide hash'lenmez.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- Şema eklemeleri ----------
alter table part_operations
    add column if not exists last_action text not null default 'start'
    check (last_action in ('start', 'continue'));

-- Bir parça için aynı anda yalnızca tek aktif işlem olabilir (yarış durumlarına karşı).
create unique index if not exists uq_part_operations_one_active
    on part_operations(part_id) where status = 'in_progress';

create table if not exists part_operation_logs (
    id uuid primary key default gen_random_uuid(),
    operation_id uuid not null references part_operations(id) on delete cascade,
    part_id uuid not null references parts(id) on delete restrict,
    worker_id uuid not null references users(id) on delete restrict,
    machine_id uuid not null references machines(id) on delete restrict,
    action text not null check (action in ('start', 'continue')),
    created_at timestamptz not null default now()
);
create index if not exists idx_part_operation_logs_part on part_operation_logs(part_id, created_at desc);

create table if not exists app_sessions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references users(id) on delete cascade,
    token_hash text not null unique,
    created_at timestamptz not null default now(),
    expires_at timestamptz not null
);

create table if not exists login_attempts (
    id bigserial primary key,
    device text not null,
    success boolean not null,
    created_at timestamptz not null default now()
);
create index if not exists idx_login_attempts_created on login_attempts(created_at);

alter table part_operation_logs enable row level security;
alter table app_sessions enable row level security;
alter table login_attempts enable row level security;

-- ---------- Tablo erişimini kapat ----------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;

-- ---------- İç yardımcılar (dışarıdan çağrılamaz) ----------
create or replace function _pw_match(p_pw text, p_hash text)
returns boolean language sql immutable
set search_path = public, extensions as $$
    select case when p_hash like '$2%' then p_hash = crypt(p_pw, p_hash) else false end;
$$;

create or replace function _session_user(p_token text)
returns users language plpgsql security definer
set search_path = public, extensions as $$
declare u users;
begin
    select us.* into u
    from users us
    join app_sessions s on s.user_id = us.id
    where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
      and s.expires_at > now();
    if not found then
        raise exception 'UCLER:Oturum süresi doldu. Lütfen tekrar giriş yapın.';
    end if;
    return u;
end $$;

create or replace function _require_role(p_token text, p_role user_role)
returns users language plpgsql security definer
set search_path = public, extensions as $$
declare u users;
begin
    u := _session_user(p_token);
    if u.role <> p_role then
        raise exception 'UCLER:Bu işlem için yetkiniz yok.';
    end if;
    return u;
end $$;

create or replace function _create_session(p_user_id uuid)
returns text language plpgsql security definer
set search_path = public, extensions as $$
declare t text := encode(gen_random_bytes(32), 'hex');
begin
    delete from app_sessions where expires_at < now();
    insert into app_sessions(user_id, token_hash, expires_at)
    values (p_user_id, encode(digest(t, 'sha256'), 'hex'), now() + interval '12 hours');
    return t;
end $$;

-- ---------- Giriş / çıkış ----------
-- Hatalı girişte exception FIRLATMAZ: aksi halde başarısız deneme kaydı geri alınırdı.
create or replace function app_login_password(p_password text, p_device text default 'unknown')
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare u users; v_dev int; v_all int;
begin
    if coalesce(length(p_password), 0) = 0 then
        return jsonb_build_object('ok', false, 'error', 'Şifre boş olamaz.');
    end if;

    delete from login_attempts where created_at < now() - interval '1 day';
    select count(*) into v_dev from login_attempts
        where device = p_device and not success and created_at > now() - interval '15 minutes';
    select count(*) into v_all from login_attempts
        where not success and created_at > now() - interval '10 minutes';

    if v_dev >= 8 or v_all >= 100 then
        return jsonb_build_object('ok', false,
            'error', 'Çok fazla hatalı deneme. Birkaç dakika sonra tekrar deneyin veya QR kod ile giriş yapın.');
    end if;

    select * into u from users where _pw_match(p_password, password_hash) limit 1;

    if not found then
        insert into login_attempts(device, success) values (p_device, false);
        return jsonb_build_object('ok', false, 'error', 'Şifre hatalı.');
    end if;

    return jsonb_build_object('ok', true, 'token', _create_session(u.id),
        'user', jsonb_build_object('id', u.id, 'full_name', u.full_name, 'role', u.role));
end $$;

create or replace function app_login_qr(p_qr text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare u users; v uuid;
begin
    begin
        v := p_qr::uuid;
    exception when others then
        return jsonb_build_object('ok', false, 'error', 'Geçersiz QR kod.');
    end;

    select * into u from users where qr_token = v;
    if not found then
        return jsonb_build_object('ok', false, 'error', 'Geçersiz QR kod.');
    end if;

    return jsonb_build_object('ok', true, 'token', _create_session(u.id),
        'user', jsonb_build_object('id', u.id, 'full_name', u.full_name, 'role', u.role));
end $$;

create or replace function app_logout(p_token text)
returns void language sql security definer
set search_path = public, extensions as $$
    delete from app_sessions
    where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
$$;

-- ---------- Yönetici ----------
create or replace function admin_create_worker(p_token text, p_name text, p_password text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare w users; v_name text := btrim(coalesce(p_name, ''));
begin
    perform _require_role(p_token, 'admin');
    if v_name = '' then raise exception 'UCLER:Ad soyad boş olamaz.'; end if;
    if length(coalesce(p_password, '')) < 6 then
        raise exception 'UCLER:Şifre en az 6 karakter olmalıdır.';
    end if;
    if exists (select 1 from users where lower(full_name) = lower(v_name)) then
        raise exception 'UCLER:Bu ad soyad zaten kayıtlı.';
    end if;
    -- Girişte yalnızca şifre sorulduğu için şifreler benzersiz olmak zorunda.
    if exists (select 1 from users where _pw_match(p_password, password_hash)) then
        raise exception 'UCLER:Bu şifre başka bir kullanıcıda kullanılıyor. Farklı bir şifre seçin.';
    end if;

    insert into users(full_name, password_hash, role)
    values (v_name, crypt(p_password, gen_salt('bf', 9)), 'worker')
    returning * into w;

    return jsonb_build_object('id', w.id, 'full_name', w.full_name,
        'qr_value', 'UCLER:U:' || w.qr_token, 'created_at', w.created_at);
end $$;

create or replace function admin_list_workers(p_token text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
begin
    perform _require_role(p_token, 'admin');
    return coalesce((
        select jsonb_agg(jsonb_build_object('id', id, 'full_name', full_name,
            'qr_value', 'UCLER:U:' || qr_token, 'created_at', created_at) order by created_at desc)
        from users where role = 'worker'), '[]'::jsonb);
end $$;

create or replace function admin_create_machine(p_token text, p_name text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare m machines; v_name text := btrim(coalesce(p_name, ''));
begin
    perform _require_role(p_token, 'admin');
    if v_name = '' then raise exception 'UCLER:Makina adı boş olamaz.'; end if;
    if exists (select 1 from machines where lower(name) = lower(v_name)) then
        raise exception 'UCLER:Bu isimde bir makina zaten var.';
    end if;
    insert into machines(name) values (v_name) returning * into m;
    return jsonb_build_object('id', m.id, 'name', m.name,
        'qr_value', 'UCLER:M:' || m.qr_token, 'created_at', m.created_at);
end $$;

create or replace function admin_list_machines(p_token text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
begin
    perform _require_role(p_token, 'admin');
    return coalesce((
        select jsonb_agg(jsonb_build_object('id', id, 'name', name,
            'qr_value', 'UCLER:M:' || qr_token, 'created_at', created_at) order by created_at desc)
        from machines), '[]'::jsonb);
end $$;

create or replace function admin_create_part(p_token text, p_name text, p_drawing_number text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare p parts; v_name text := btrim(coalesce(p_name, '')); v_dn text := btrim(coalesce(p_drawing_number, ''));
begin
    perform _require_role(p_token, 'admin');
    if v_name = '' then raise exception 'UCLER:Parça adı boş olamaz.'; end if;
    if v_dn = '' then raise exception 'UCLER:Resim numarası boş olamaz.'; end if;
    insert into parts(name, drawing_number) values (v_name, v_dn) returning * into p;
    return jsonb_build_object('id', p.id, 'name', p.name, 'drawing_number', p.drawing_number,
        'qr_value', 'UCLER:P:' || p.qr_token, 'created_at', p.created_at);
end $$;

create or replace function admin_list_parts(p_token text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
begin
    perform _require_role(p_token, 'admin');
    return coalesce((
        select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'drawing_number', drawing_number,
            'qr_value', 'UCLER:P:' || qr_token, 'created_at', created_at) order by created_at desc)
        from parts), '[]'::jsonb);
end $$;

create or replace function admin_active_operations(p_token text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
begin
    perform _require_role(p_token, 'admin');
    return coalesce((
        select jsonb_agg(jsonb_build_object(
            'id', o.id, 'part_name', p.name, 'drawing_number', p.drawing_number,
            'worker_name', u.full_name, 'machine_name', m.name,
            'last_action', o.last_action, 'started_at', o.started_at, 'updated_at', o.updated_at)
            order by o.updated_at desc)
        from part_operations o
        join parts p on p.id = o.part_id
        join users u on u.id = o.worker_id
        join machines m on m.id = o.machine_id
        where o.status = 'in_progress'), '[]'::jsonb);
end $$;

-- ---------- Çalışan ----------
create or replace function worker_list_machines(p_token text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare w users;
begin
    w := _require_role(p_token, 'worker');
    return coalesce((
        select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'assigned_at', wm.assigned_at)
            order by wm.assigned_at desc)
        from worker_machines wm join machines m on m.id = wm.machine_id
        where wm.worker_id = w.id), '[]'::jsonb);
end $$;

create or replace function worker_add_machine(p_token text, p_qr text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare w users; m machines; v uuid; n int;
begin
    w := _require_role(p_token, 'worker');
    begin
        v := p_qr::uuid;
    exception when others then
        raise exception 'UCLER:Geçersiz makina QR kodu.';
    end;
    select * into m from machines where qr_token = v;
    if not found then raise exception 'UCLER:Geçersiz makina QR kodu.'; end if;

    insert into worker_machines(worker_id, machine_id) values (w.id, m.id)
    on conflict (worker_id, machine_id) do nothing;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'UCLER:Bu makina zaten hesabınıza ekli.'; end if;

    return jsonb_build_object('id', m.id, 'name', m.name);
end $$;

create or replace function worker_scan_part(p_token text, p_qr text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare w users; p parts; v uuid; v_active jsonb; v_machines jsonb;
begin
    w := _require_role(p_token, 'worker');
    begin
        v := p_qr::uuid;
    exception when others then
        raise exception 'UCLER:Geçersiz parça QR kodu.';
    end;
    select * into p from parts where qr_token = v;
    if not found then raise exception 'UCLER:Geçersiz parça QR kodu.'; end if;

    select jsonb_build_object('worker_name', u.full_name, 'machine_name', m.name,
                              'last_action', o.last_action, 'updated_at', o.updated_at)
      into v_active
    from part_operations o
    join users u on u.id = o.worker_id
    join machines m on m.id = o.machine_id
    where o.part_id = p.id and o.status = 'in_progress';

    select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name) order by m.name), '[]'::jsonb)
      into v_machines
    from worker_machines wm join machines m on m.id = wm.machine_id
    where wm.worker_id = w.id;

    return jsonb_build_object(
        'part', jsonb_build_object('id', p.id, 'name', p.name, 'drawing_number', p.drawing_number),
        'active_operation', v_active,
        'machines', v_machines);
end $$;

-- Başlat ya da devam et: parça satırı kilitlenir, iki işçi aynı anda okutsa bile tutarlı kalır.
create or replace function worker_start_part(p_token text, p_part_id uuid, p_machine_id uuid)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare w users; o part_operations; v_action text;
begin
    w := _require_role(p_token, 'worker');

    perform 1 from parts where id = p_part_id for update;
    if not found then raise exception 'UCLER:Parça bulunamadı.'; end if;

    if not exists (select 1 from worker_machines where worker_id = w.id and machine_id = p_machine_id) then
        raise exception 'UCLER:Bu makina hesabınıza tanımlı değil.';
    end if;

    select * into o from part_operations
    where part_id = p_part_id and status = 'in_progress' for update;

    if found then
        update part_operations
           set worker_id = w.id, machine_id = p_machine_id, last_action = 'continue'
         where id = o.id
        returning * into o;
        v_action := 'continue';
    else
        insert into part_operations(part_id, worker_id, machine_id, status, last_action)
        values (p_part_id, w.id, p_machine_id, 'in_progress', 'start')
        returning * into o;
        v_action := 'start';
    end if;

    insert into part_operation_logs(operation_id, part_id, worker_id, machine_id, action)
    values (o.id, p_part_id, w.id, p_machine_id, v_action);

    return jsonb_build_object('action', v_action);
end $$;

-- ---------- İlk yönetici (yalnızca SQL Editor'den çalıştırılır) ----------
create or replace function bootstrap_admin(p_name text, p_password text)
returns text language plpgsql security definer
set search_path = public, extensions as $$
declare v_name text := btrim(coalesce(p_name, ''));
begin
    if v_name = '' then raise exception 'Ad boş olamaz.'; end if;
    if length(coalesce(p_password, '')) < 8 then raise exception 'Yönetici şifresi en az 8 karakter olmalı.'; end if;
    if exists (select 1 from users where lower(full_name) <> lower(v_name) and _pw_match(p_password, password_hash)) then
        raise exception 'Bu şifre başka bir kullanıcıda kullanılıyor.';
    end if;

    update users set password_hash = crypt(p_password, gen_salt('bf', 10)), role = 'admin'
     where lower(full_name) = lower(v_name);
    if not found then
        insert into users(full_name, password_hash, role)
        values (v_name, crypt(p_password, gen_salt('bf', 10)), 'admin');
    end if;
    return 'ok';
end $$;

-- ---------- Çalıştırma izinleri ----------
revoke all on function
    _pw_match(text, text), _session_user(text), _require_role(text, user_role), _create_session(uuid),
    bootstrap_admin(text, text)
from public, anon, authenticated;

grant execute on function
    app_login_password(text, text), app_login_qr(text), app_logout(text),
    admin_create_worker(text, text, text), admin_list_workers(text),
    admin_create_machine(text, text), admin_list_machines(text),
    admin_create_part(text, text, text), admin_list_parts(text), admin_active_operations(text),
    worker_list_machines(text), worker_add_machine(text, text), worker_scan_part(text, text),
    worker_start_part(text, uuid, uuid)
to anon, authenticated;
