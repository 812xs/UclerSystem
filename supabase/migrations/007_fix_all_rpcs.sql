-- =====================================================================
-- 007 - Tüm yeni RPC'leri düzelt
-- Gerçek şema: users tablosu (workers değil), token tabanlı auth
-- Admin kullanıcılar worker işlemlerini de yapabilir
-- =====================================================================

-- part_operation_logs tablosuna 'complete' action'ı ekle
ALTER TABLE part_operation_logs
    DROP CONSTRAINT IF EXISTS part_operation_logs_action_check;
ALTER TABLE part_operation_logs
    ADD CONSTRAINT part_operation_logs_action_check
    CHECK (action IN ('start', 'continue', 'complete'));

-- part_operations tablosuna 'complete' last_action ekle
ALTER TABLE part_operations
    DROP CONSTRAINT IF EXISTS part_operations_last_action_check;
ALTER TABLE part_operations
    ADD CONSTRAINT part_operations_last_action_check
    CHECK (last_action IN ('start', 'continue', 'complete'));

-- =====================================================================
-- worker_active_operations: Çalışanın (veya adminin) aktif işlemlerini döner
-- =====================================================================
CREATE OR REPLACE FUNCTION worker_active_operations(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user users;
BEGIN
    v_user := _session_user(p_token);

    RETURN COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
            'id',           o.id,
            'part_id',      o.part_id,
            'part_name',    p.name,
            'machine_id',   o.machine_id,
            'machine_name', m.name,
            'last_action',  o.last_action,
            'updated_at',   o.updated_at
        ) ORDER BY o.updated_at DESC)
        FROM part_operations o
        JOIN parts    p ON p.id = o.part_id
        JOIN machines m ON m.id = o.machine_id
        WHERE o.worker_id = v_user.id
          AND o.status = 'in_progress'
    ), '[]'::jsonb);
END;
$$;

-- =====================================================================
-- worker_complete_operation: Çalışan aktif işlemini tamamlar
-- =====================================================================
CREATE OR REPLACE FUNCTION worker_complete_operation(p_token text, p_operation_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user       users;
    v_part_id    uuid;
    v_machine_id uuid;
    v_part_name  text;
BEGIN
    v_user := _session_user(p_token);

    SELECT o.part_id, o.machine_id, p.name
    INTO v_part_id, v_machine_id, v_part_name
    FROM part_operations o
    JOIN parts p ON p.id = o.part_id
    WHERE o.id = p_operation_id
      AND o.worker_id = v_user.id
      AND o.status = 'in_progress';

    IF v_part_id IS NULL THEN
        RAISE EXCEPTION 'UCLER:İşlem bulunamadı veya bu işlem size ait değil.';
    END IF;

    UPDATE part_operations
    SET status      = 'completed',
        last_action = 'complete',
        updated_at  = now()
    WHERE id = p_operation_id;

    INSERT INTO part_operation_logs(operation_id, part_id, worker_id, machine_id, action)
    VALUES (p_operation_id, v_part_id, v_user.id, v_machine_id, 'complete');

    RETURN jsonb_build_object(
        'operation_id', p_operation_id,
        'part_name',    v_part_name
    );
END;
$$;

-- =====================================================================
-- admin_part_route: Bir parçanın tüm işlem geçmişini döner
-- =====================================================================
CREATE OR REPLACE FUNCTION admin_part_route(p_token text, p_part_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user users;
BEGIN
    v_user := _session_user(p_token);
    IF v_user.role <> 'admin' THEN
        RAISE EXCEPTION 'UCLER:Bu işlem için yetkiniz yok.';
    END IF;

    RETURN COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
            'id',           l.id,
            'worker_name',  u.full_name,
            'machine_name', m.name,
            'action',       l.action,
            'created_at',   l.created_at
        ) ORDER BY l.created_at ASC)
        FROM part_operation_logs l
        JOIN users    u ON u.id = l.worker_id
        JOIN machines m ON m.id = l.machine_id
        WHERE l.part_id = p_part_id
    ), '[]'::jsonb);
END;
$$;

-- =====================================================================
-- admin_create_admin: Yeni yönetici oluşturur
-- =====================================================================
CREATE OR REPLACE FUNCTION admin_create_admin(p_token text, p_name text, p_password text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user  users;
    v_new   users;
    v_name  text := btrim(coalesce(p_name, ''));
BEGIN
    v_user := _require_role(p_token, 'admin');

    IF v_name = '' THEN RAISE EXCEPTION 'UCLER:Ad soyad boş olamaz.'; END IF;
    IF length(coalesce(p_password, '')) < 4 THEN
        RAISE EXCEPTION 'UCLER:Şifre en az 4 karakter olmalıdır.';
    END IF;
    IF EXISTS (SELECT 1 FROM users WHERE lower(full_name) = lower(v_name)) THEN
        RAISE EXCEPTION 'UCLER:Bu ad soyad zaten kayıtlı.';
    END IF;

    INSERT INTO users(full_name, password_hash, role)
    VALUES (v_name, crypt(p_password, gen_salt('bf', 9)), 'admin')
    RETURNING * INTO v_new;

    RETURN jsonb_build_object(
        'id',        v_new.id,
        'full_name', v_new.full_name,
        'role',      'admin',
        'qr_value',  'UCLER:U:' || v_new.qr_token,
        'created_at', v_new.created_at
    );
END;
$$;

-- =====================================================================
-- admin_list_admins: Tüm yöneticileri listeler
-- =====================================================================
CREATE OR REPLACE FUNCTION admin_list_admins(p_token text)
RETURNS jsonb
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
            'id',        id,
            'full_name', full_name,
            'qr_value',  'UCLER:U:' || qr_token,
            'created_at', created_at
        ) ORDER BY created_at DESC)
        FROM users
        WHERE role = 'admin'
    ), '[]'::jsonb);
END;
$$;

-- =====================================================================
-- worker_get_profile: Kullanıcı profili ve istatistikleri
-- =====================================================================
CREATE OR REPLACE FUNCTION worker_get_profile(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user           users;
    v_machine_count  bigint;
    v_completed_parts bigint;
BEGIN
    v_user := _session_user(p_token);

    SELECT COUNT(*)
    INTO v_machine_count
    FROM worker_machines
    WHERE worker_id = v_user.id;

    SELECT COUNT(DISTINCT part_id)
    INTO v_completed_parts
    FROM part_operations
    WHERE worker_id = v_user.id
      AND status = 'completed';

    RETURN jsonb_build_object(
        'id',              v_user.id,
        'full_name',       v_user.full_name,
        'role',            v_user.role,
        'created_at',      v_user.created_at,
        'machine_count',   v_machine_count,
        'completed_parts', v_completed_parts
    );
END;
$$;

-- =====================================================================
-- worker_change_password: Şifre değiştir
-- =====================================================================
CREATE OR REPLACE FUNCTION worker_change_password(p_token text, p_current_password text, p_new_password text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user users;
BEGIN
    v_user := _session_user(p_token);

    IF NOT _pw_match(p_current_password, v_user.password_hash) THEN
        RAISE EXCEPTION 'UCLER:Mevcut şifre hatalı.';
    END IF;

    IF length(coalesce(p_new_password, '')) < 4 THEN
        RAISE EXCEPTION 'UCLER:Yeni şifre en az 4 karakter olmalıdır.';
    END IF;

    UPDATE users
    SET password_hash = crypt(p_new_password, gen_salt('bf', 9))
    WHERE id = v_user.id;
END;
$$;

-- =====================================================================
-- worker_list_machines: Admin de kendi makinalarını görebilir
-- =====================================================================
CREATE OR REPLACE FUNCTION worker_list_machines(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user users;
BEGIN
    v_user := _session_user(p_token);

    RETURN COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
            'id', m.id, 'name', m.name, 'assigned_at', wm.assigned_at
        ) ORDER BY wm.assigned_at DESC)
        FROM worker_machines wm
        JOIN machines m ON m.id = wm.machine_id
        WHERE wm.worker_id = v_user.id
    ), '[]'::jsonb);
END;
$$;

-- =====================================================================
-- worker_add_machine: Admin de makina ekleyebilir
-- =====================================================================
CREATE OR REPLACE FUNCTION worker_add_machine(p_token text, p_qr text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user users;
    m      machines;
    v      uuid;
    n      int;
BEGIN
    v_user := _session_user(p_token);

    BEGIN
        v := p_qr::uuid;
    EXCEPTION WHEN others THEN
        RAISE EXCEPTION 'UCLER:Geçersiz makina QR kodu.';
    END;

    SELECT * INTO m FROM machines WHERE qr_token = v;
    IF NOT FOUND THEN RAISE EXCEPTION 'UCLER:Geçersiz makina QR kodu.'; END IF;

    INSERT INTO worker_machines(worker_id, machine_id) VALUES (v_user.id, m.id)
    ON CONFLICT (worker_id, machine_id) DO NOTHING;
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n = 0 THEN RAISE EXCEPTION 'UCLER:Bu makina zaten hesabınıza ekli.'; END IF;

    RETURN jsonb_build_object('id', m.id, 'name', m.name);
END;
$$;

-- =====================================================================
-- worker_scan_part: Admin de parça tarayabilir
-- =====================================================================
CREATE OR REPLACE FUNCTION worker_scan_part(p_token text, p_qr text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user     users;
    p          parts;
    v          uuid;
    v_active   jsonb;
    v_machines jsonb;
BEGIN
    v_user := _session_user(p_token);

    BEGIN
        v := p_qr::uuid;
    EXCEPTION WHEN others THEN
        RAISE EXCEPTION 'UCLER:Geçersiz parça QR kodu.';
    END;

    SELECT * INTO p FROM parts WHERE qr_token = v;
    IF NOT FOUND THEN RAISE EXCEPTION 'UCLER:Geçersiz parça QR kodu.'; END IF;

    SELECT jsonb_build_object(
        'worker_name', u.full_name,
        'machine_name', m.name,
        'last_action', o.last_action,
        'updated_at', o.updated_at
    ) INTO v_active
    FROM part_operations o
    JOIN users    u ON u.id = o.worker_id
    JOIN machines m ON m.id = o.machine_id
    WHERE o.part_id = p.id AND o.status = 'in_progress';

    SELECT COALESCE(jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name) ORDER BY m.name), '[]'::jsonb)
    INTO v_machines
    FROM worker_machines wm
    JOIN machines m ON m.id = wm.machine_id
    WHERE wm.worker_id = v_user.id;

    RETURN jsonb_build_object(
        'part', jsonb_build_object('id', p.id, 'name', p.name, 'drawing_number', p.drawing_number),
        'active_operation', v_active,
        'machines', v_machines
    );
END;
$$;

-- =====================================================================
-- worker_start_part: Admin de parça işleyebilir
-- =====================================================================
CREATE OR REPLACE FUNCTION worker_start_part(p_token text, p_part_id uuid, p_machine_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user   users;
    o        part_operations;
    v_action text;
BEGIN
    v_user := _session_user(p_token);

    PERFORM 1 FROM parts WHERE id = p_part_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'UCLER:Parça bulunamadı.'; END IF;

    IF NOT EXISTS (
        SELECT 1 FROM worker_machines
        WHERE worker_id = v_user.id AND machine_id = p_machine_id
    ) THEN
        RAISE EXCEPTION 'UCLER:Bu makina hesabınıza tanımlı değil.';
    END IF;

    SELECT * INTO o FROM part_operations
    WHERE part_id = p_part_id AND status = 'in_progress' FOR UPDATE;

    IF FOUND THEN
        UPDATE part_operations
        SET worker_id = v_user.id, machine_id = p_machine_id, last_action = 'continue'
        WHERE id = o.id
        RETURNING * INTO o;
        v_action := 'continue';
    ELSE
        INSERT INTO part_operations(part_id, worker_id, machine_id, status, last_action)
        VALUES (p_part_id, v_user.id, p_machine_id, 'in_progress', 'start')
        RETURNING * INTO o;
        v_action := 'start';
    END IF;

    INSERT INTO part_operation_logs(operation_id, part_id, worker_id, machine_id, action)
    VALUES (o.id, p_part_id, v_user.id, p_machine_id, v_action);

    RETURN jsonb_build_object('action', v_action);
END;
$$;

-- =====================================================================
-- İzinleri güncelle
-- =====================================================================
GRANT EXECUTE ON FUNCTION
    worker_active_operations(text),
    worker_complete_operation(text, uuid),
    admin_part_route(text, uuid),
    admin_create_admin(text, text, text),
    admin_list_admins(text),
    worker_get_profile(text),
    worker_change_password(text, text, text),
    worker_list_machines(text),
    worker_add_machine(text, text),
    worker_scan_part(text, text),
    worker_start_part(text, uuid, uuid)
TO anon, authenticated;
