-- admin_create_admin: Yeni yönetici kullanıcı oluşturur
CREATE OR REPLACE FUNCTION admin_create_admin(
    p_name     text,
    p_password text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_caller_id uuid;
    v_qr_token  text;
    v_worker_id uuid;
BEGIN
    SELECT id INTO v_caller_id
    FROM workers
    WHERE auth_user_id = auth.uid()
      AND role = 'admin';

    IF v_caller_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHORIZED';
    END IF;

    IF length(trim(p_name)) = 0 THEN
        RAISE EXCEPTION 'NAME_REQUIRED';
    END IF;

    IF length(p_password) < 4 THEN
        RAISE EXCEPTION 'PASSWORD_TOO_SHORT';
    END IF;

    v_qr_token := 'A-' || gen_random_uuid()::text;

    INSERT INTO workers (full_name, password_hash, role, qr_token)
    VALUES (
        trim(p_name),
        crypt(p_password, gen_salt('bf', 10)),
        'admin',
        v_qr_token
    )
    RETURNING id INTO v_worker_id;

    RETURN jsonb_build_object(
        'id',        v_worker_id,
        'full_name', trim(p_name),
        'role',      'admin',
        'qr_token',  v_qr_token
    );
END;
$$;

REVOKE ALL ON FUNCTION admin_create_admin(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION admin_create_admin(text, text) TO authenticated;

-- admin_list_admins: Tüm yöneticileri listeler
CREATE OR REPLACE FUNCTION admin_list_admins()
RETURNS TABLE (
    id         uuid,
    full_name  text,
    qr_token   text,
    created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM workers
        WHERE auth_user_id = auth.uid()
          AND role = 'admin'
    ) THEN
        RAISE EXCEPTION 'UNAUTHORIZED';
    END IF;

    RETURN QUERY
    SELECT
        w.id,
        w.full_name,
        w.qr_token,
        w.created_at
    FROM workers w
    WHERE w.role = 'admin'
    ORDER BY w.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION admin_list_admins() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION admin_list_admins() TO authenticated;
