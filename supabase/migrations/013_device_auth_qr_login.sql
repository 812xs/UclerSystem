-- ============================================================
-- Migration 013: Cihaz yetkilendirme genişletme + QR login
-- ============================================================

-- authorized_devices tablosuna ip_address ve platform kolonları ekle
ALTER TABLE authorized_devices
    ADD COLUMN IF NOT EXISTS ip_address TEXT,
    ADD COLUMN IF NOT EXISTS platform   TEXT NOT NULL DEFAULT 'Windows';

-- ============================================================
-- RPC: worker_add_authorized_device (güncellendi)
-- QR formatı: DEVICE:<platform>:<ip>:<uuid>
-- ============================================================
CREATE OR REPLACE FUNCTION worker_add_authorized_device(p_token TEXT, p_device_token TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user        users;
    v_parts       TEXT[];
    v_platform    TEXT;
    v_ip          TEXT;
    v_uuid        TEXT;
    v_device_name TEXT;
BEGIN
    v_user := _require_role(p_token, 'admin');

    IF TRIM(p_device_token) = '' THEN
        RAISE EXCEPTION 'UCLER:Cihaz kodu boş olamaz.';
    END IF;

    v_parts := string_to_array(p_device_token, ':');
    IF array_length(v_parts, 1) < 4 OR v_parts[1] <> 'DEVICE' THEN
        RAISE EXCEPTION 'UCLER:Geçersiz QR kodu. Masaüstü uygulamasından üretilen QR kodu okutun.';
    END IF;

    v_platform    := v_parts[2];
    v_ip          := v_parts[3];
    v_uuid        := v_parts[4];
    v_device_name := v_platform;

    IF EXISTS (
        SELECT 1 FROM authorized_devices
        WHERE device_token = p_device_token
    ) THEN
        RAISE EXCEPTION 'UCLER:Bu cihaz zaten yetkilendirilmiş.';
    END IF;

    INSERT INTO authorized_devices (owner_id, device_name, device_token, ip_address, platform)
    VALUES (v_user.id, v_device_name, p_device_token, v_ip, v_platform);
END;
$$;

-- ============================================================
-- RPC: worker_list_authorized_devices (güncellendi — ip ve platform döner)
-- ============================================================
DROP FUNCTION IF EXISTS worker_list_authorized_devices(TEXT);
CREATE OR REPLACE FUNCTION worker_list_authorized_devices(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user users;
BEGIN
    v_user := _require_role(p_token, 'admin');

    RETURN COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
            'id',          ad.id,
            'device_name', ad.device_name,
            'platform',    ad.platform,
            'ip_address',  COALESCE(ad.ip_address, '—'),
            'created_at',  ad.created_at
        ) ORDER BY ad.created_at DESC)
        FROM authorized_devices ad
        WHERE ad.owner_id = v_user.id
    ), '[]'::jsonb);
END;
$$;

-- ============================================================
-- RPC: worker_remove_authorized_device (değişmedi, GRANT yenilendi)
-- ============================================================
CREATE OR REPLACE FUNCTION worker_remove_authorized_device(p_token TEXT, p_device_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user users;
BEGIN
    v_user := _require_role(p_token, 'admin');

    DELETE FROM authorized_devices
    WHERE id = p_device_id AND owner_id = v_user.id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'UCLER:Cihaz bulunamadı.';
    END IF;
END;
$$;

-- ============================================================
-- RPC: desktop_verify_device (değişmedi)
-- ============================================================
CREATE OR REPLACE FUNCTION desktop_verify_device(p_device_token TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM authorized_devices WHERE device_token = p_device_token
    );
END;
$$;

-- ============================================================
-- RPC: desktop_login_with_device
-- Masaüstü QR ile giriş: cihaz token doğrula + admin token döndür
-- ============================================================
CREATE OR REPLACE FUNCTION desktop_login_with_device(p_device_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_owner_id UUID;
    v_user     users;
    v_session  app_sessions;
BEGIN
    SELECT owner_id INTO v_owner_id
    FROM authorized_devices
    WHERE device_token = p_device_token;

    IF v_owner_id IS NULL THEN
        RAISE EXCEPTION 'UCLER:Bu cihaz yetkilendirilmemiş. Mobil uygulamadan yetkilendirme yapın.';
    END IF;

    SELECT * INTO v_user FROM users WHERE id = v_owner_id AND role = 'admin';
    IF v_user.id IS NULL THEN
        RAISE EXCEPTION 'UCLER:Yetkilendirme sahibi bulunamadı.';
    END IF;

    INSERT INTO app_sessions (user_id, token_hash, expires_at)
    VALUES (
        v_user.id,
        encode(digest(gen_random_uuid()::text, 'sha256'), 'hex'),
        NOW() + INTERVAL '8 hours'
    )
    RETURNING * INTO v_session;

    RETURN jsonb_build_object(
        'token', v_session.token_hash,
        'user', jsonb_build_object(
            'id',         v_user.id,
            'full_name',  v_user.full_name,
            'role',       v_user.role
        )
    );
END;
$$;

-- ============================================================
-- GRANT
-- ============================================================
REVOKE ALL ON FUNCTION
    worker_list_authorized_devices(TEXT),
    worker_add_authorized_device(TEXT, TEXT),
    worker_remove_authorized_device(TEXT, UUID),
    desktop_verify_device(TEXT),
    desktop_login_with_device(TEXT)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION
    worker_list_authorized_devices(TEXT),
    worker_add_authorized_device(TEXT, TEXT),
    worker_remove_authorized_device(TEXT, UUID),
    desktop_verify_device(TEXT),
    desktop_login_with_device(TEXT)
TO anon, authenticated;
