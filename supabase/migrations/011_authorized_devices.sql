-- ============================================================
-- Migration 011: Yetkilendirilmiş cihazlar tablosu ve RPC'leri
-- ============================================================

CREATE TABLE IF NOT EXISTS authorized_devices (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    device_name TEXT NOT NULL,
    device_token TEXT NOT NULL UNIQUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_authorized_devices_owner ON authorized_devices(owner_id);
CREATE INDEX IF NOT EXISTS idx_authorized_devices_token ON authorized_devices(device_token);

-- ============================================================
-- RPC: worker_list_authorized_devices
-- ============================================================
CREATE OR REPLACE FUNCTION worker_list_authorized_devices(p_token TEXT)
RETURNS TABLE (
    id           UUID,
    device_name  TEXT,
    device_token TEXT,
    created_at   TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user users;
BEGIN
    v_user := _require_role(p_token, 'admin');

    RETURN QUERY
    SELECT
        ad.id,
        ad.device_name,
        ad.device_token,
        ad.created_at
    FROM authorized_devices ad
    WHERE ad.owner_id = v_user.id
    ORDER BY ad.created_at DESC;
END;
$$;

-- ============================================================
-- RPC: worker_add_authorized_device
-- Cihaz token'ı "DEVICE:<device_name>:<uuid>" formatında gelir.
-- ============================================================
CREATE OR REPLACE FUNCTION worker_add_authorized_device(p_token TEXT, p_device_token TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user       users;
    v_parts      TEXT[];
    v_device_name TEXT;
    v_device_uuid TEXT;
BEGIN
    v_user := _require_role(p_token, 'admin');

    IF TRIM(p_device_token) = '' THEN
        RAISE EXCEPTION 'UCLER:Cihaz kodu boş olamaz.';
    END IF;

    v_parts := string_to_array(p_device_token, ':');
    IF array_length(v_parts, 1) < 3 OR v_parts[1] <> 'DEVICE' THEN
        RAISE EXCEPTION 'UCLER:Geçersiz cihaz kodu formatı.';
    END IF;

    v_device_name := v_parts[2];
    v_device_uuid := v_parts[3];

    IF EXISTS (
        SELECT 1 FROM authorized_devices
        WHERE device_token = p_device_token AND owner_id = v_user.id
    ) THEN
        RAISE EXCEPTION 'UCLER:Bu cihaz zaten yetkilendirilmiş.';
    END IF;

    INSERT INTO authorized_devices (owner_id, device_name, device_token)
    VALUES (v_user.id, v_device_name, p_device_token);
END;
$$;

-- ============================================================
-- RPC: worker_remove_authorized_device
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
-- RPC: desktop_verify_device
-- Masaüstü uygulaması giriş sırasında cihaz doğrulaması için kullanır.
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
-- GRANT
-- ============================================================
GRANT EXECUTE ON FUNCTION
    worker_list_authorized_devices(TEXT),
    worker_add_authorized_device(TEXT, TEXT),
    worker_remove_authorized_device(TEXT, UUID),
    desktop_verify_device(TEXT)
TO anon, authenticated;
