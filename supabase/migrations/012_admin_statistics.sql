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
    v_overtime_stats jsonb;
    v_leave_stats    jsonb;
    v_status_stats   jsonb;
    v_longest_part   jsonb;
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
    ) row;

    SELECT COALESCE(
        jsonb_build_object(
            'part_name',      p.name,
            'drawing_number', p.drawing_number,
            'total_seconds',  EXTRACT(EPOCH FROM (
                (CASE WHEN o.status = 'completed' THEN o.updated_at ELSE NOW() END) - o.started_at
            ))::bigint
        ),
        '{}'::jsonb
    )
    INTO v_longest_part
    FROM part_operations o
    JOIN parts p ON p.id = o.part_id
    ORDER BY (
        (CASE WHEN o.status = 'completed' THEN o.updated_at ELSE NOW() END) - o.started_at
    ) DESC
    LIMIT 1;

    RETURN jsonb_build_object(
        'machines',       v_machine_stats,
        'workers',        v_worker_stats,
        'overtime_forms', v_overtime_stats,
        'leave_forms',    v_leave_stats,
        'status_forms',   v_status_stats,
        'longest_part',   COALESCE(v_longest_part, '{}'::jsonb)
    );
END;
$$;

REVOKE ALL ON FUNCTION admin_statistics(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION admin_statistics(TEXT) TO anon, authenticated;
