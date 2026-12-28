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
