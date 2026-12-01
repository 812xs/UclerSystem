-- worker_get_profile: Çalışanın profil bilgilerini ve istatistiklerini döner
CREATE OR REPLACE FUNCTION worker_get_profile()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_worker_id      uuid;
    v_full_name      text;
    v_role           text;
    v_created_at     timestamptz;
    v_machine_count  bigint;
    v_completed_parts bigint;
BEGIN
    SELECT id, full_name, role, created_at
    INTO v_worker_id, v_full_name, v_role, v_created_at
    FROM workers
    WHERE auth_user_id = auth.uid();

    IF v_worker_id IS NULL THEN
        RAISE EXCEPTION 'WORKER_NOT_FOUND';
    END IF;

    SELECT COUNT(*)
    INTO v_machine_count
    FROM worker_machines
    WHERE worker_id = v_worker_id;

    SELECT COUNT(DISTINCT part_id)
    INTO v_completed_parts
    FROM operations
    WHERE worker_id = v_worker_id
      AND status = 'completed';

    RETURN jsonb_build_object(
        'id',              v_worker_id,
        'full_name',       v_full_name,
        'role',            v_role,
        'created_at',      v_created_at,
        'machine_count',   v_machine_count,
        'completed_parts', v_completed_parts
    );
END;
$$;

REVOKE ALL ON FUNCTION worker_get_profile() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION worker_get_profile() TO authenticated;

-- worker_change_password: Çalışanın şifresini değiştirir
CREATE OR REPLACE FUNCTION worker_change_password(
    p_current_password text,
    p_new_password     text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_worker_id    uuid;
    v_stored_hash  text;
BEGIN
    SELECT id, password_hash
    INTO v_worker_id, v_stored_hash
    FROM workers
    WHERE auth_user_id = auth.uid();

    IF v_worker_id IS NULL THEN
        RAISE EXCEPTION 'WORKER_NOT_FOUND';
    END IF;

    IF v_stored_hash IS DISTINCT FROM crypt(p_current_password, v_stored_hash) THEN
        RAISE EXCEPTION 'INVALID_CURRENT_PASSWORD';
    END IF;

    IF length(p_new_password) < 4 THEN
        RAISE EXCEPTION 'PASSWORD_TOO_SHORT';
    END IF;

    UPDATE workers
    SET password_hash = crypt(p_new_password, gen_salt('bf', 10))
    WHERE id = v_worker_id;
END;
$$;

REVOKE ALL ON FUNCTION worker_change_password(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION worker_change_password(text, text) TO authenticated;
