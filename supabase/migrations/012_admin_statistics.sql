-- ============================================================
-- Migration 012: Admin istatistik RPC'leri
-- ============================================================

CREATE OR REPLACE FUNCTION admin_statistics(p_token TEXT)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_machine_stats  jsonb;
    v_worker_stats   jsonb;
    v_longest_ops    jsonb;
    v_overtime_stats jsonb;
    v_leave_stats    jsonb;
    v_status_stats   jsonb;
BEGIN
    PERFORM _require_role(p_token, 'admin');

    SELECT COALESCE(jsonb_agg(row ORDER BY row.total_operations DESC), '[]'::jsonb)
    INTO v_machine_stats
    FROM (
        SELECT
            m.id,
            m.name,
            COUNT(o.id) AS total_operations,
            COALESCE(SUM(
                EXTRACT(EPOCH FROM (
                    CASE WHEN o.status = 'completed' THEN o.updated_at ELSE NOW() END
                    - o.started_at
                ))
            ), 0)::bigint AS total_seconds
        FROM machines m
        LEFT JOIN part_operations o ON o.machine_id = m.id
        GROUP BY m.id, m.name
        ORDER BY total_operations DESC
        LIMIT 10
    ) row;

    SELECT COALESCE(jsonb_agg(row ORDER BY row.total_operations DESC), '[]'::jsonb)
    INTO v_worker_stats
    FROM (
        SELECT
            u.id,
            u.full_name,
            COUNT(o.id) AS total_operations,
            COALESCE(SUM(
                EXTRACT(EPOCH FROM (
                    CASE WHEN o.status = 'completed' THEN o.updated_at ELSE NOW() END
                    - o.started_at
                ))
            ), 0)::bigint AS total_seconds
        FROM users u
        LEFT JOIN part_operations o ON o.worker_id = u.id
        WHERE u.role = 'worker'
        GROUP BY u.id, u.full_name
        ORDER BY total_operations DESC
        LIMIT 10
    ) row;

    SELECT COALESCE(jsonb_agg(row ORDER BY row.duration_seconds DESC), '[]'::jsonb)
    INTO v_longest_ops
    FROM (
        SELECT
            p.name        AS part_name,
            p.drawing_number,
            u.full_name   AS worker_name,
            m.name        AS machine_name,
            EXTRACT(EPOCH FROM (
                CASE WHEN o.status = 'completed' THEN o.updated_at ELSE NOW() END
                - o.started_at
            ))::bigint AS duration_seconds
        FROM part_operations o
        JOIN parts    p ON p.id = o.part_id
        JOIN users    u ON u.id = o.worker_id
        JOIN machines m ON m.id = o.machine_id
        ORDER BY duration_seconds DESC
        LIMIT 10
    ) row;

    SELECT COALESCE(jsonb_agg(row ORDER BY row.form_count DESC), '[]'::jsonb)
    INTO v_overtime_stats
    FROM (
        SELECT
            u.id,
            u.full_name,
            COUNT(f.id) AS form_count
        FROM users u
        LEFT JOIN overtime_forms f ON f.user_id = u.id
        WHERE u.role = 'worker'
        GROUP BY u.id, u.full_name
        ORDER BY form_count DESC
        LIMIT 10
    ) row;

    SELECT COALESCE(jsonb_agg(row ORDER BY row.form_count DESC), '[]'::jsonb)
    INTO v_leave_stats
    FROM (
        SELECT
            u.id,
            u.full_name,
            COUNT(f.id) AS form_count
        FROM users u
        LEFT JOIN leave_forms f ON f.user_id = u.id
        WHERE u.role = 'worker'
        GROUP BY u.id, u.full_name
        ORDER BY form_count DESC
        LIMIT 10
    ) row;

    SELECT COALESCE(jsonb_agg(row ORDER BY row.form_count DESC), '[]'::jsonb)
    INTO v_status_stats
    FROM (
        SELECT
            u.id,
            u.full_name,
            COUNT(f.id) AS form_count
        FROM users u
        LEFT JOIN status_reports f ON f.user_id = u.id
        WHERE u.role = 'worker'
        GROUP BY u.id, u.full_name
        ORDER BY form_count DESC
        LIMIT 10
    ) row;

    RETURN jsonb_build_object(
        'machines',       v_machine_stats,
        'workers',        v_worker_stats,
        'longest_ops',    v_longest_ops,
        'overtime_forms', v_overtime_stats,
        'leave_forms',    v_leave_stats,
        'status_forms',   v_status_stats
    );
END;
$$;

-- ============================================================
-- Migration 013: admin_delete_admin RPC
-- ============================================================

CREATE OR REPLACE FUNCTION admin_delete_admin(p_token TEXT, p_admin_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_caller users;
BEGIN
    v_caller := _require_role(p_token, 'admin');

    IF v_caller.id = p_admin_id THEN
        RAISE EXCEPTION 'UCLER:Kendi hesabınızı silemezsiniz.';
    END IF;

    DELETE FROM users WHERE id = p_admin_id AND role = 'admin';
    IF NOT FOUND THEN
        RAISE EXCEPTION 'UCLER:Yönetici bulunamadı.';
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION admin_statistics(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION admin_statistics(TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION admin_delete_admin(TEXT, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION admin_delete_admin(TEXT, UUID) TO anon, authenticated;
