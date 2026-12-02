-- ============================================================
-- Migration 010: Çalışan, Makina, Parça güncelleme ve silme RPC'leri
-- ============================================================

-- ============================================================
-- RPC: admin_update_worker
-- ============================================================
CREATE OR REPLACE FUNCTION admin_update_worker(p_token TEXT, p_worker_id UUID, p_name TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user users;
BEGIN
    v_user := _require_role(p_token, 'admin');

    IF TRIM(p_name) = '' THEN
        RAISE EXCEPTION 'UCLER:Ad soyad boş olamaz.';
    END IF;

    UPDATE users SET full_name = TRIM(p_name) WHERE id = p_worker_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'UCLER:Çalışan bulunamadı.';
    END IF;
END;
$$;

-- ============================================================
-- RPC: admin_delete_worker
-- ============================================================
CREATE OR REPLACE FUNCTION admin_delete_worker(p_token TEXT, p_worker_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user users;
BEGIN
    v_user := _require_role(p_token, 'admin');

    DELETE FROM users WHERE id = p_worker_id AND role = 'worker';
    IF NOT FOUND THEN
        RAISE EXCEPTION 'UCLER:Çalışan bulunamadı.';
    END IF;
END;
$$;

-- ============================================================
-- RPC: admin_update_machine
-- ============================================================
CREATE OR REPLACE FUNCTION admin_update_machine(p_token TEXT, p_machine_id UUID, p_name TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user users;
BEGIN
    v_user := _require_role(p_token, 'admin');

    IF TRIM(p_name) = '' THEN
        RAISE EXCEPTION 'UCLER:Makina adı boş olamaz.';
    END IF;

    UPDATE machines SET name = TRIM(p_name) WHERE id = p_machine_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'UCLER:Makina bulunamadı.';
    END IF;
END;
$$;

-- ============================================================
-- RPC: admin_delete_machine
-- ============================================================
CREATE OR REPLACE FUNCTION admin_delete_machine(p_token TEXT, p_machine_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user users;
BEGIN
    v_user := _require_role(p_token, 'admin');

    DELETE FROM machines WHERE id = p_machine_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'UCLER:Makina bulunamadı.';
    END IF;
END;
$$;

-- ============================================================
-- RPC: admin_update_part
-- ============================================================
CREATE OR REPLACE FUNCTION admin_update_part(p_token TEXT, p_part_id UUID, p_name TEXT, p_drawing_number TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user users;
BEGIN
    v_user := _require_role(p_token, 'admin');

    IF TRIM(p_name) = '' THEN
        RAISE EXCEPTION 'UCLER:Parça adı boş olamaz.';
    END IF;

    IF TRIM(p_drawing_number) = '' THEN
        RAISE EXCEPTION 'UCLER:Resim numarası boş olamaz.';
    END IF;

    UPDATE parts
    SET name = TRIM(p_name), drawing_number = TRIM(p_drawing_number)
    WHERE id = p_part_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'UCLER:Parça bulunamadı.';
    END IF;
END;
$$;

-- ============================================================
-- RPC: admin_delete_part
-- ============================================================
CREATE OR REPLACE FUNCTION admin_delete_part(p_token TEXT, p_part_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user users;
BEGIN
    v_user := _require_role(p_token, 'admin');

    DELETE FROM parts WHERE id = p_part_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'UCLER:Parça bulunamadı.';
    END IF;
END;
$$;

-- ============================================================
-- GRANT
-- ============================================================
GRANT EXECUTE ON FUNCTION
    admin_update_worker(TEXT, UUID, TEXT),
    admin_delete_worker(TEXT, UUID),
    admin_update_machine(TEXT, UUID, TEXT),
    admin_delete_machine(TEXT, UUID),
    admin_update_part(TEXT, UUID, TEXT, TEXT),
    admin_delete_part(TEXT, UUID)
TO anon, authenticated;
