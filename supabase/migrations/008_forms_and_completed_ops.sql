-- ============================================================
-- Migration 008: Forms tabloları, tamamlanan işlemler, rota düzeltmesi
-- ============================================================

-- admin_active_operations: part_id alanı eklendi (rota görüntüleme için)
CREATE OR REPLACE FUNCTION admin_active_operations(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    PERFORM _require_role(p_token, 'admin');
    RETURN COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
            'id',             o.id,
            'part_id',        o.part_id,
            'part_name',      p.name,
            'drawing_number', p.drawing_number,
            'worker_name',    u.full_name,
            'machine_name',   m.name,
            'last_action',    o.last_action,
            'started_at',     o.started_at,
            'updated_at',     o.updated_at
        ) ORDER BY o.updated_at DESC)
        FROM part_operations o
        JOIN parts    p ON p.id = o.part_id
        JOIN users    u ON u.id = o.worker_id
        JOIN machines m ON m.id = o.machine_id
        WHERE o.status = 'in_progress'
    ), '[]'::jsonb);
END;
$$;


-- Mesai formları tablosu
CREATE TABLE IF NOT EXISTS overtime_forms (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    department  TEXT NOT NULL,
    work_date   DATE NOT NULL,
    start_time  TIME NOT NULL,
    end_time    TIME NOT NULL,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'Europe/Istanbul')
);

CREATE INDEX IF NOT EXISTS idx_overtime_forms_user_id ON overtime_forms(user_id);
CREATE INDEX IF NOT EXISTS idx_overtime_forms_submitted_at ON overtime_forms(submitted_at DESC);

-- İzin formları tablosu
CREATE TABLE IF NOT EXISTS leave_forms (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    department  TEXT NOT NULL,
    leave_date  DATE NOT NULL,
    reason      TEXT NOT NULL,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'Europe/Istanbul')
);

CREATE INDEX IF NOT EXISTS idx_leave_forms_user_id ON leave_forms(user_id);
CREATE INDEX IF NOT EXISTS idx_leave_forms_submitted_at ON leave_forms(submitted_at DESC);

-- ============================================================
-- RPC: worker_submit_overtime
-- ============================================================
CREATE OR REPLACE FUNCTION worker_submit_overtime(
    p_token      TEXT,
    p_department TEXT,
    p_work_date  TEXT,
    p_start_time TEXT,
    p_end_time   TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
BEGIN
    v_user_id := _session_user(p_token);
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Oturum geçersiz.';
    END IF;

    INSERT INTO overtime_forms (user_id, department, work_date, start_time, end_time)
    VALUES (
        v_user_id,
        p_department,
        p_work_date::DATE,
        p_start_time::TIME,
        p_end_time::TIME
    );
END;
$$;

-- ============================================================
-- RPC: worker_submit_leave
-- ============================================================
CREATE OR REPLACE FUNCTION worker_submit_leave(
    p_token      TEXT,
    p_department TEXT,
    p_leave_date TEXT,
    p_reason     TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
BEGIN
    v_user_id := _session_user(p_token);
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Oturum geçersiz.';
    END IF;

    INSERT INTO leave_forms (user_id, department, leave_date, reason)
    VALUES (
        v_user_id,
        p_department,
        p_leave_date::DATE,
        p_reason
    );
END;
$$;

-- ============================================================
-- RPC: admin_completed_operations
-- ============================================================
CREATE OR REPLACE FUNCTION admin_completed_operations(p_token TEXT)
RETURNS TABLE (
    id             UUID,
    part_id        UUID,
    part_name      TEXT,
    drawing_number TEXT,
    worker_name    TEXT,
    machine_name   TEXT,
    updated_at     TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
BEGIN
    v_user_id := _require_role(p_token, 'admin');

    RETURN QUERY
    SELECT
        po.id,
        p.id          AS part_id,
        p.name        AS part_name,
        p.drawing_number,
        u.full_name   AS worker_name,
        m.name        AS machine_name,
        po.updated_at
    FROM part_operations po
    JOIN parts p ON p.id = po.part_id
    JOIN users u ON u.id = po.worker_id
    JOIN machines m ON m.id = po.machine_id
    WHERE po.last_action = 'complete'
    ORDER BY po.updated_at DESC;
END;
$$;

-- ============================================================
-- RPC: admin_get_forms
-- ============================================================
CREATE OR REPLACE FUNCTION admin_get_forms(p_token TEXT, p_type TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
    v_result  JSONB;
BEGIN
    v_user_id := _require_role(p_token, 'admin');

    IF p_type = 'overtime' THEN
        SELECT jsonb_agg(
            jsonb_build_object(
                'id',           f.id,
                'full_name',    u.full_name,
                'department',   f.department,
                'work_date',    TO_CHAR(f.work_date, 'DD.MM.YYYY'),
                'start_time',   TO_CHAR(f.start_time, 'HH24:MI'),
                'end_time',     TO_CHAR(f.end_time, 'HH24:MI'),
                'submitted_at', f.submitted_at
            ) ORDER BY f.submitted_at DESC
        )
        INTO v_result
        FROM overtime_forms f
        JOIN users u ON u.id = f.user_id;

    ELSIF p_type = 'leave' THEN
        SELECT jsonb_agg(
            jsonb_build_object(
                'id',           f.id,
                'full_name',    u.full_name,
                'department',   f.department,
                'leave_date',   TO_CHAR(f.leave_date, 'DD.MM.YYYY'),
                'reason',       f.reason,
                'submitted_at', f.submitted_at
            ) ORDER BY f.submitted_at DESC
        )
        INTO v_result
        FROM leave_forms f
        JOIN users u ON u.id = f.user_id;

    ELSIF p_type = 'status' THEN
        v_result := '[]'::JSONB;

    ELSE
        RAISE EXCEPTION 'Geçersiz form tipi: %', p_type;
    END IF;

    RETURN COALESCE(v_result, '[]'::JSONB);
END;
$$;

-- ============================================================
-- GRANT
-- ============================================================
GRANT EXECUTE ON FUNCTION
    admin_active_operations(text),
    worker_submit_overtime(TEXT, TEXT, TEXT, TEXT, TEXT),
    worker_submit_leave(TEXT, TEXT, TEXT, TEXT),
    admin_completed_operations(TEXT),
    admin_get_forms(TEXT, TEXT)
TO anon, authenticated;
