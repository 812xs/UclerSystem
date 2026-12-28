-- =====================================================================
-- Üçler Makina - 000: Eski kurulumdan yükseltme (güvenle tekrar çalıştırılabilir)
--
-- Daha önce "kullanıcı adı + şifre" sürümü kurulduysa:
--   * Eski RPC fonksiyonları (app_*, me_*, mgmt_*, device_*, desktop_*, _*) silinir;
--     001-004 bunları şifre-only sürümleriyle yeniden oluşturur.
--   * users.username sütunu kaldırılır.
-- TABLO VERİLERİ (kullanıcılar, makinalar, parçalar, formlar) SİLİNMEZ.
-- Temiz kurulumda hiçbir şey yapmaz.
-- =====================================================================
do $$
declare r record;
begin
    for r in
        select p.oid::regprocedure as sig
        from pg_proc p
        join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public'
          and p.prokind = 'f'
          and p.proname ~ '^(app|me|mgmt|device|desktop)_|^_(delete_user|keep_one_admin|b64|can_manage|role_rank|is_desktop_role|d|hours|sha|pw_match|pw_taken|user_json|session_user|require_rank|require_mgmt|create_session)$'
    loop
        execute 'drop function if exists ' || r.sig || ' cascade';
    end loop;
end $$;

do $$ begin
    if exists (select 1 from information_schema.columns
               where table_schema = 'public' and table_name = 'users' and column_name = 'username') then
        alter table public.users drop column username cascade;
    end if;
end $$;

-- =====================================================================
-- Üçler Makina - 001: Şema, yardımcılar, giriş / oturum
--
-- Güvenlik modeli (referans projedeki gibi):
--   * Uygulamalara gömülü "anon" anahtarı herkesçe çıkarılabilir; bu yüzden
--     anon/authenticated rollerinin tablolara HİÇBİR erişimi yoktur.
--   * İstemciler yalnızca SECURITY DEFINER RPC fonksiyonlarını çağırır;
--     her fonksiyon oturum anahtarını ve rolü sunucuda doğrular.
--   * Şifreler bcrypt ile saklanır. QR token'ları DEĞİŞMEZ ve SİLİNMEZ
--     (kayıtlar silinmez, yalnızca pasif yapılır).
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- Türler ----------
do $$ begin
    create type user_role as enum ('founder', 'manager', 'developer', 'tech_office', 'worker');
exception when duplicate_object then null; end $$;
do $$ begin
    create type operation_status as enum ('in_progress', 'completed');
exception when duplicate_object then null; end $$;
do $$ begin
    create type form_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;
do $$ begin
    create type status_reason as enum ('machine_fault', 'material_shortage', 'maintenance', 'other');
exception when duplicate_object then null; end $$;

-- ---------- Tablolar ----------
create table if not exists users (
    id              uuid primary key default gen_random_uuid(),
    full_name       text not null,
    password_hash   text not null,
    role            user_role not null default 'worker',
    qr_token        uuid not null unique default gen_random_uuid(),
    is_active       boolean not null default true,
    last_department text,
    created_at      timestamptz not null default now(),
    updated_at      timestamptz not null default now()
);

-- Silinen hesaplar listelerden kalkar; geçmiş kayıtlar (iş, form) için satır korunur.
alter table users add column if not exists deleted_at timestamptz;

create table if not exists machines (
    id         uuid primary key default gen_random_uuid(),
    name       text not null,
    area       text,                         -- Hat A, Hat B ... (opsiyonel)
    qr_token   uuid not null unique default gen_random_uuid(),
    is_active  boolean not null default true,
    created_at timestamptz not null default now()
);
alter table machines add column if not exists deleted_at timestamptz;
-- Silinen makinanın adı yeniden kullanılabilsin.
drop index if exists uq_machines_name;
create unique index uq_machines_name on machines (lower(name)) where deleted_at is null;

create table if not exists parts (
    id             uuid primary key default gen_random_uuid(),
    name           text not null,
    drawing_number text not null,            -- Parça resim numarası
    qr_token       uuid not null unique default gen_random_uuid(),
    is_active      boolean not null default true,
    created_at     timestamptz not null default now()
);
alter table parts add column if not exists deleted_at timestamptz;

-- "Makinalarım": çalışanın QR okutarak listesine eklediği makinalar
create table if not exists part_files (
    id          uuid primary key default gen_random_uuid(),
    part_id     uuid not null references parts(id) on delete restrict,
    name        text not null,
    source_path text not null default '',
    page        integer not null default 1,
    width       integer not null default 0,
    height      integer not null default 0,
    data        bytea not null,
    thumb       bytea not null default ''::bytea,
    created_at  timestamptz not null default now()
);
create index if not exists idx_part_files_part on part_files (part_id, created_at);

create table if not exists user_machines (
    user_id    uuid not null references users(id) on delete restrict,
    machine_id uuid not null references machines(id) on delete restrict,
    added_at   timestamptz not null default now(),
    primary key (user_id, machine_id)
);

create table if not exists part_operations (
    id           uuid primary key default gen_random_uuid(),
    part_id      uuid not null references parts(id) on delete restrict,
    worker_id    uuid not null references users(id) on delete restrict,
    machine_id   uuid not null references machines(id) on delete restrict,
    status       operation_status not null default 'in_progress',
    last_action  text not null default 'start' check (last_action in ('start', 'continue')),
    started_at   timestamptz not null default now(),
    updated_at   timestamptz not null default now(),
    completed_at timestamptz
);
create index if not exists idx_part_operations_worker on part_operations (worker_id, status);
create index if not exists idx_part_operations_part on part_operations (part_id);
-- Bir parça için aynı anda tek aktif işlem (yarış durumlarına karşı)
create unique index if not exists uq_part_operations_one_active
    on part_operations (part_id) where status = 'in_progress';

create table if not exists part_operation_logs (
    id           uuid primary key default gen_random_uuid(),
    operation_id uuid not null references part_operations(id) on delete restrict,
    part_id      uuid not null references parts(id) on delete restrict,
    worker_id    uuid not null references users(id) on delete restrict,
    machine_id   uuid not null references machines(id) on delete restrict,
    action       text not null check (action in ('start', 'continue', 'complete')),
    created_at   timestamptz not null default now()
);
create index if not exists idx_part_logs_part on part_operation_logs (part_id, created_at);
create index if not exists idx_part_logs_created on part_operation_logs (created_at);
create index if not exists idx_part_logs_worker on part_operation_logs (worker_id, created_at);

create table if not exists overtime_forms (
    id          uuid primary key default gen_random_uuid(),
    user_id     uuid not null references users(id) on delete restrict,
    department  text not null,
    work_date   date not null,
    start_time  time not null,
    end_time    time not null,
    status      form_status not null default 'pending',
    reviewed_by uuid references users(id),
    reviewed_at timestamptz,
    review_note text,
    created_at  timestamptz not null default now()
);
create index if not exists idx_overtime_user on overtime_forms (user_id, created_at desc);
create index if not exists idx_overtime_date on overtime_forms (work_date);

create table if not exists leave_forms (
    id          uuid primary key default gen_random_uuid(),
    user_id     uuid not null references users(id) on delete restrict,
    department  text not null,
    leave_date  date not null,
    reason      text not null,
    status      form_status not null default 'pending',
    reviewed_by uuid references users(id),
    reviewed_at timestamptz,
    review_note text,
    created_at  timestamptz not null default now()
);
create index if not exists idx_leave_user on leave_forms (user_id, created_at desc);
create index if not exists idx_leave_date on leave_forms (leave_date);

create table if not exists purchase_forms (
    id           uuid primary key default gen_random_uuid(),
    user_id      uuid not null references users(id) on delete restrict,
    product_name text not null,
    quantity     integer not null check (quantity > 0),
    reason       text not null,
    status       form_status not null default 'pending',
    reviewed_by  uuid references users(id),
    reviewed_at  timestamptz,
    review_note  text,
    created_at   timestamptz not null default now()
);
create index if not exists idx_purchase_user on purchase_forms (user_id, created_at desc);
create index if not exists idx_purchase_created on purchase_forms (created_at);

create table if not exists status_reports (
    id          uuid primary key default gen_random_uuid(),
    user_id     uuid not null references users(id) on delete restrict,
    department  text not null,
    reason      status_reason not null,
    description text not null default '',
    status      text not null default 'open' check (status in ('open', 'resolved')),
    resolved_by uuid references users(id),
    resolved_at timestamptz,
    created_at  timestamptz not null default now()
);
create index if not exists idx_status_user on status_reports (user_id, created_at desc);
create index if not exists idx_status_created on status_reports (created_at);

-- Masaüstü cihaz yetkilendirmesi (mobil uygulamadan QR ile)
create table if not exists authorized_devices (
    id            uuid primary key default gen_random_uuid(),
    owner_id      uuid not null references users(id) on delete cascade,
    platform      text not null default 'Windows',
    label         text not null default '',
    pair_hash     text not null unique,      -- sha256(eşleşme kodu)
    secret_hash   text,                      -- sha256(cihaz sırrı); ilk girişte oluşur
    authorized_at timestamptz not null default now(),
    last_login_at timestamptz,
    revoked_at    timestamptz
);
create index if not exists idx_devices_owner on authorized_devices (owner_id);

create table if not exists app_sessions (
    id         uuid primary key default gen_random_uuid(),
    user_id    uuid not null references users(id) on delete cascade,
    device_id  uuid references authorized_devices(id) on delete cascade,
    client     text not null default 'mobile' check (client in ('mobile', 'desktop')),
    token_hash text not null unique,
    created_at timestamptz not null default now(),
    expires_at timestamptz not null
);
create index if not exists idx_sessions_user on app_sessions (user_id);

create table if not exists login_attempts (
    id         bigserial primary key,
    device     text not null,
    success    boolean not null,
    created_at timestamptz not null default now()
);
create index if not exists idx_login_attempts_created on login_attempts (created_at);

-- ---------- Silinmezlik / değişmezlik ----------
create or replace function _forbid_delete() returns trigger
language plpgsql as $$
begin
    raise exception 'UCLER:Kayıtlar silinemez; pasif yapılabilir (QR kod sonsuza dek rezerve kalır).';
end $$;

create or replace function _lock_qr_token() returns trigger
language plpgsql as $$
begin
    if new.qr_token is distinct from old.qr_token then
        raise exception 'UCLER:QR kod değiştirilemez.';
    end if;
    return new;
end $$;

drop trigger if exists trg_users_nodelete on users;
create trigger trg_users_nodelete before delete on users for each row execute function _forbid_delete();
drop trigger if exists trg_machines_nodelete on machines;
create trigger trg_machines_nodelete before delete on machines for each row execute function _forbid_delete();
drop trigger if exists trg_parts_nodelete on parts;
create trigger trg_parts_nodelete before delete on parts for each row execute function _forbid_delete();

drop trigger if exists trg_users_qrlock on users;
create trigger trg_users_qrlock before update on users for each row execute function _lock_qr_token();
drop trigger if exists trg_machines_qrlock on machines;
create trigger trg_machines_qrlock before update on machines for each row execute function _lock_qr_token();
drop trigger if exists trg_parts_qrlock on parts;
create trigger trg_parts_qrlock before update on parts for each row execute function _lock_qr_token();

create or replace function _touch_updated_at() returns trigger
language plpgsql as $$
begin
    new.updated_at = now();
    return new;
end $$;
drop trigger if exists trg_users_touch on users;
create trigger trg_users_touch before update on users for each row execute function _touch_updated_at();
drop trigger if exists trg_ops_touch on part_operations;
create trigger trg_ops_touch before update on part_operations for each row execute function _touch_updated_at();

-- ---------- RLS: tablolara doğrudan erişim yok ----------
alter table users               enable row level security;
alter table machines            enable row level security;
alter table parts               enable row level security;
alter table user_machines       enable row level security;
alter table part_files          enable row level security;
alter table part_operations     enable row level security;
alter table part_operation_logs enable row level security;
alter table overtime_forms      enable row level security;
alter table leave_forms         enable row level security;
alter table purchase_forms      enable row level security;
alter table status_reports      enable row level security;
alter table authorized_devices  enable row level security;
alter table app_sessions        enable row level security;
alter table login_attempts      enable row level security;

-- ---------- İç yardımcılar (istemciden çağrılamaz; bkz. 004) ----------
create or replace function _role_rank(r user_role) returns int
language sql immutable as $$
    select case r
        -- Kurucu, Geliştirici ve Teknik Ofis eşit (tam) yetkilidir.
        when 'founder'     then 100
        when 'developer'   then 100
        when 'tech_office' then 100
        when 'manager'     then 70
        else 10 end;
$$;

-- Tam yetkililer herkesi (birbirleri dahil) yönetir; diğerleri yalnızca kendinden düşük rütbeyi.
create or replace function _can_manage(me user_role, other user_role) returns boolean
language sql immutable as $$
    select _role_rank(me) >= 100 or _role_rank(other) < _role_rank(me);
$$;

-- Masaüstüne girebilen roller: Kurucu / Müdür / Geliştirici / Teknik Ofis
create or replace function _is_desktop_role(r user_role) returns boolean
language sql immutable as $$ select _role_rank(r) >= 50; $$;

create or replace function _d(ts timestamptz) returns date
language sql immutable as $$ select (ts at time zone 'Europe/Istanbul')::date; $$;

create or replace function _hours(s time, e time) returns numeric
language sql immutable as $$
    select round((extract(epoch from (case when e > s then e - s else e - s + interval '24 hours' end)) / 3600.0)::numeric, 2);
$$;

create or replace function _sha(t text) returns text
language sql immutable
set search_path = public, extensions as $$
    select encode(digest(coalesce(t, ''), 'sha256'), 'hex');
$$;

create or replace function _pw_match(p_pw text, p_hash text) returns boolean
language sql immutable
set search_path = public, extensions as $$
    select p_hash = crypt(p_pw, p_hash);
$$;

-- Şifre başka bir kullanıcıda kullanılıyor mu? (giriş yalnızca şifre ile olduğundan benzersiz olmalı)
create or replace function _pw_taken(p_pw text, p_except uuid default null) returns boolean
language sql stable
set search_path = public, extensions as $$
    select exists (select 1 from users where (p_except is null or id <> p_except) and _pw_match(p_pw, password_hash));
$$;

create or replace function _user_json(u users) returns jsonb
language sql immutable as $$
    select jsonb_build_object(
        'id', u.id, 'full_name', u.full_name,
        'role', u.role, 'is_active', u.is_active,
        'qr_value', 'UCLERQR:U:' || u.qr_token, 'created_at', u.created_at);
$$;

create or replace function _session_user(p_token text) returns users
language plpgsql security definer
set search_path = public, extensions as $$
declare u users;
begin
    select us.* into u
    from users us
    join app_sessions s on s.user_id = us.id
    where s.token_hash = _sha(p_token) and s.expires_at > now() and us.is_active;
    if not found then
        raise exception 'UCLER:Oturum süresi doldu. Lütfen tekrar giriş yapın.';
    end if;
    return u;
end $$;

create or replace function _require_rank(p_token text, p_min int) returns users
language plpgsql security definer
set search_path = public, extensions as $$
declare u users;
begin
    u := _session_user(p_token);
    if _role_rank(u.role) < p_min then
        raise exception 'UCLER:Bu işlem için yetkiniz yok.';
    end if;
    return u;
end $$;

-- Yönetim paneli: Teknik Ofis yalnızca masaüstünden girer; mobilde Müdür, Kurucu, Geliştirici.
create or replace function _require_mgmt(p_token text, p_min int) returns users
language plpgsql security definer
set search_path = public, extensions as $$
declare u users;
begin
    u := _require_rank(p_token, p_min);
    if u.role = 'tech_office' and exists (
        select 1 from app_sessions where token_hash = _sha(p_token) and client = 'mobile') then
        raise exception 'UCLER:Mobil yönetim paneline yalnızca Müdür, Kurucu ve Geliştirici erişebilir.';
    end if;
    return u;
end $$;

create or replace function _create_session(p_user_id uuid, p_client text, p_device uuid default null)
returns text language plpgsql security definer
set search_path = public, extensions as $$
declare t text := encode(gen_random_bytes(32), 'hex');
begin
    delete from app_sessions where expires_at < now();
    insert into app_sessions (user_id, device_id, client, token_hash, expires_at)
    values (p_user_id, p_device, p_client, _sha(t),
            now() + (case when p_client = 'desktop' then interval '12 hours' else interval '30 days' end));
    return t;
end $$;

-- ---------- Giriş / çıkış ----------
-- Yalnızca ŞİFRE ile giriş (kullanıcı adı yok): şifreler kullanıcılar arasında benzersizdir.
-- Hatalı girişte exception FIRLATILMAZ; aksi halde başarısız deneme kaydı geri alınırdı.
create or replace function app_login_password(
    p_password text, p_device text default 'unknown', p_client text default 'mobile')
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare u users; v_dev int; v_all int;
begin
    if p_client not in ('mobile', 'desktop') then
        return jsonb_build_object('ok', false, 'error', 'Geçersiz istemci.');
    end if;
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

    select * into u from users where is_active and _pw_match(p_password, password_hash) limit 1;
    if not found then
        insert into login_attempts (device, success) values (p_device, false);
        return jsonb_build_object('ok', false, 'error', 'Şifre hatalı.');
    end if;

    if p_client = 'desktop' and not _is_desktop_role(u.role) then
        return jsonb_build_object('ok', false, 'error', 'Masaüstü uygulamasına giriş yetkiniz yok.');
    end if;

    return jsonb_build_object('ok', true, 'token', _create_session(u.id, p_client),
        'user', _user_json(u));
end $$;

-- Kişisel QR ile giriş (mobil). Masaüstü için cihaz QR'ı kullanılır (bkz. 003).
create or replace function app_login_qr(p_qr text, p_device text default 'unknown')
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare u users; v uuid; v_dev int;
begin
    select count(*) into v_dev from login_attempts
        where device = p_device and not success and created_at > now() - interval '15 minutes';
    if v_dev >= 10 then
        return jsonb_build_object('ok', false, 'error', 'Çok fazla hatalı deneme. Birkaç dakika sonra tekrar deneyin.');
    end if;

    begin
        v := p_qr::uuid;
    exception when others then
        insert into login_attempts (device, success) values (p_device, false);
        return jsonb_build_object('ok', false, 'error', 'Geçersiz QR kod.');
    end;

    select * into u from users where qr_token = v and is_active;
    if not found then
        insert into login_attempts (device, success) values (p_device, false);
        return jsonb_build_object('ok', false, 'error', 'Geçersiz QR kod.');
    end if;

    return jsonb_build_object('ok', true, 'token', _create_session(u.id, 'mobile'),
        'user', _user_json(u));
end $$;

create or replace function app_logout(p_token text) returns void
language sql security definer
set search_path = public, extensions as $$
    delete from app_sessions where token_hash = _sha(p_token);
$$;

create or replace function app_me(p_token text) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
declare u users;
begin
    u := _session_user(p_token);
    return _user_json(u) || jsonb_build_object('last_department', u.last_department);
end $$;

create or replace function app_change_password(p_token text, p_current text, p_new text)
returns void language plpgsql security definer
set search_path = public, extensions as $$
declare u users;
begin
    u := _session_user(p_token);
    if not _pw_match(p_current, u.password_hash) then
        raise exception 'UCLER:Mevcut şifre hatalı.';
    end if;
    if length(coalesce(p_new, '')) < 6 then
        raise exception 'UCLER:Yeni şifre en az 6 karakter olmalıdır.';
    end if;
    if _pw_taken(p_new, u.id) then
        raise exception 'UCLER:Bu şifre başka bir kullanıcıda kullanılıyor. Farklı bir şifre seçin.';
    end if;
    update users set password_hash = crypt(p_new, gen_salt('bf', 8)) where id = u.id;
    -- Diğer oturumları kapat (mevcut oturum açık kalır)
    delete from app_sessions where user_id = u.id and token_hash <> _sha(p_token);
end $$;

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

-- =====================================================================
-- Üçler Makina - 004: Parça resimleri
-- Masaüstü, ortak alandaki resim/PDF'leri sayfa sayfa JPEG'e çevirip yükler;
-- mobil ve masaüstü yalnızca oturumla okur (teknik resimler herkese açık değildir).
-- =====================================================================
create or replace function _b64(b bytea) returns text
language sql immutable as $$ select translate(encode(b, 'base64'), E'\n\r', ''); $$;

create or replace function me_list_part_files(p_token text, p_part_id uuid) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
declare u users; v_staff boolean;
begin
    u := _session_user(p_token);
    v_staff := _role_rank(u.role) >= 50;
    return coalesce((
        select jsonb_agg(jsonb_build_object(
            'id', f.id, 'name', f.name, 'page', f.page, 'width', f.width, 'height', f.height,
            'thumb', _b64(f.thumb),
            'source_path', case when v_staff then f.source_path end)
            order by f.first_at, f.source_path, f.page)
        from (select x.*, min(x.created_at) over (partition by x.source_path) as first_at
              from part_files x where x.part_id = p_part_id) f), '[]'::jsonb);
end $$;

create or replace function me_get_part_file(p_token text, p_file_id uuid) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
declare f part_files;
begin
    perform _session_user(p_token);
    select * into f from part_files where id = p_file_id;
    if not found then raise exception 'UCLER:Resim bulunamadı.'; end if;
    return jsonb_build_object('id', f.id, 'data', _b64(f.data));
end $$;

create or replace function mgmt_add_part_file(
    p_token text, p_part_id uuid, p_name text, p_source_path text, p_page int,
    p_width int, p_height int, p_data text, p_thumb text)
returns uuid language plpgsql security definer
set search_path = public, extensions as $$
declare v_data bytea; v_id uuid;
begin
    perform _require_mgmt(p_token, 50);
    if not exists (select 1 from parts where id = p_part_id and deleted_at is null) then raise exception 'UCLER:Parça bulunamadı.'; end if;
    v_data := decode(p_data, 'base64');
    if length(v_data) > 4 * 1024 * 1024 then raise exception 'UCLER:Resim çok büyük.'; end if;
    delete from part_files where part_id = p_part_id and source_path = coalesce(p_source_path, '') and page = p_page;
    insert into part_files (part_id, name, source_path, page, width, height, data, thumb)
    values (p_part_id, btrim(coalesce(p_name, 'resim')), coalesce(p_source_path, ''), p_page,
            coalesce(p_width, 0), coalesce(p_height, 0), v_data, decode(coalesce(p_thumb, ''), 'base64'))
    returning id into v_id;
    return v_id;
end $$;

create or replace function mgmt_remove_part_file(p_token text, p_file_id uuid)
returns void language plpgsql security definer
set search_path = public, extensions as $$
begin
    perform _require_mgmt(p_token, 50);
    delete from part_files where id = p_file_id;
end $$;

-- =====================================================================
-- Üçler Makina - 005: Yeni (incelenmemiş) form sayıları
-- Masaüstü Form Yönetimi rozeti ve anlık bildirim için hafif sorgu.
-- =====================================================================
create or replace function mgmt_pending_forms(p_token text)
returns jsonb language plpgsql security definer stable
set search_path = public, extensions as $$
declare
    v_o int; v_l int; v_s int; v_p int; v_latest timestamptz;
begin
    perform _require_mgmt(p_token, 50);
    select count(*) into v_o from overtime_forms where status = 'pending';
    select count(*) into v_l from leave_forms where status = 'pending';
    select count(*) into v_s from status_reports where status = 'open';
    select count(*) into v_p from purchase_forms where status = 'pending';
    select max(t) into v_latest from (
        select max(created_at) t from overtime_forms where status = 'pending'
        union all select max(created_at) from leave_forms where status = 'pending'
        union all select max(created_at) from status_reports where status = 'open'
        union all select max(created_at) from purchase_forms where status = 'pending') x;
    return jsonb_build_object('overtime', v_o, 'leave', v_l, 'status', v_s, 'purchase', v_p,
        'total', v_o + v_l + v_s + v_p, 'latest', v_latest);
end $$;

-- =====================================================================
-- Üçler Makina - 006: Yetkiler
-- İstemciler (anon) yalnızca app_*, me_*, mgmt_*, device_*, desktop_* RPC'lerini
-- çağırabilir. "_" ile başlayan iç yardımcılar ve tablolar kapalıdır.
-- =====================================================================
do $$
declare r record;
begin
    if exists (select 1 from pg_roles where rolname = 'anon') then
        revoke all on all tables in schema public from anon, authenticated;
        revoke all on all sequences in schema public from anon, authenticated;
        revoke execute on all functions in schema public from public, anon, authenticated;

        for r in
            select p.oid::regprocedure as sig
            from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public'
              and p.proname ~ '^(app|me|mgmt|device|desktop)_'
        loop
            execute format('grant execute on function %s to anon, authenticated', r.sig);
        end loop;

        alter default privileges in schema public revoke all on tables from anon, authenticated;
        alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
    end if;
end $$;

