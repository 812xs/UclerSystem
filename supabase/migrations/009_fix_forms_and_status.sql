-- ============================================================
-- Migration 009: Form RPC düzeltmeleri + status_reports tablosu
-- ============================================================

-- Durum raporları tablosu
CREATE TABLE IF NOT EXISTS status_reports (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    department   TEXT NOT NULL,
    reason       TEXT NOT NULL,
    description  TEXT,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'Europe/Istanbul')
);

CREATE INDEX IF NOT EXISTS idx_status_reports_user_id ON status_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_status_reports_submitted_at ON status_reports(submitted_at DESC);

-- ============================================================
-- RPC: worker_submit_overtime (düzeltildi — _session_user users döner)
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
SET search_path = public, extensions
AS $$
DECLARE
    v_user users;
BEGIN
    v_user := _session_user(p_token);
    IF v_user.id IS NULL THEN
        RAISE EXCEPTION 'UCLER:Oturum geçersiz.';
    END IF;

    INSERT INTO overtime_forms (user_id, department, work_date, start_time, end_time)
    VALUES (
        v_user.id,
        p_department,
        p_work_date::DATE,
        p_start_time::TIME,
        p_end_time::TIME
    );
END;
$$;

-- ============================================================
-- RPC: worker_submit_leave (düzeltildi)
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
SET search_path = public, extensions
AS $$
DECLARE
    v_user users;
BEGIN
    v_user := _session_user(p_token);
    IF v_user.id IS NULL THEN
        RAISE EXCEPTION 'UCLER:Oturum geçersiz.';
    END IF;

    INSERT INTO leave_forms (user_id, department, leave_date, reason)
    VALUES (
        v_user.id,
        p_department,
        p_leave_date::DATE,
        p_reason
    );
END;
$$;

-- ============================================================
-- RPC: worker_submit_status
-- ============================================================
CREATE OR REPLACE FUNCTION worker_submit_status(
    p_token       TEXT,
    p_department  TEXT,
    p_reason      TEXT,
    p_description TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user users;
BEGIN
    v_user := _session_user(p_token);
    IF v_user.id IS NULL THEN
        RAISE EXCEPTION 'UCLER:Oturum geçersiz.';
    END IF;

    INSERT INTO status_reports (user_id, department, reason, description)
    VALUES (
        v_user.id,
        p_department,
        p_reason,
        NULLIF(TRIM(p_description), '')
    );
END;
$$;

-- ============================================================
-- RPC: admin_completed_operations (düzeltildi — _require_role users döner)
-- ============================================================
DROP FUNCTION IF EXISTS admin_completed_operations(TEXT);
CREATE OR REPLACE FUNCTION admin_completed_operations(p_token TEXT)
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
            'id',             po.id,
            'part_id',        p.id,
            'part_name',      p.name,
            'drawing_number', p.drawing_number,
            'worker_name',    u.full_name,
            'machine_name',   m.name,
            'updated_at',     po.updated_at
        ) ORDER BY po.updated_at DESC)
        FROM part_operations po
        JOIN parts    p ON p.id = po.part_id
        JOIN users    u ON u.id = po.worker_id
        JOIN machines m ON m.id = po.machine_id
        WHERE po.last_action = 'complete'
    ), '[]'::JSONB);
END;
$$;

-- ============================================================
-- RPC: admin_get_forms (düzeltildi + status_reports eklendi)
-- ============================================================
DROP FUNCTION IF EXISTS admin_get_forms(TEXT, TEXT);
CREATE OR REPLACE FUNCTION admin_get_forms(p_token TEXT, p_type TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user   users;
    v_result JSONB;
BEGIN
    v_user := _require_role(p_token, 'admin');

    IF p_type = 'overtime' THEN
        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id',           f.id,
                'full_name',    u.full_name,
                'department',   f.department,
                'work_date',    TO_CHAR(f.work_date, 'DD.MM.YYYY'),
                'start_time',   TO_CHAR(f.start_time, 'HH24:MI'),
                'end_time',     TO_CHAR(f.end_time, 'HH24:MI'),
                'submitted_at', f.submitted_at
            ) ORDER BY f.submitted_at DESC
        ), '[]'::JSONB)
        INTO v_result
        FROM overtime_forms f
        JOIN users u ON u.id = f.user_id;

    ELSIF p_type = 'leave' THEN
        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id',           f.id,
                'full_name',    u.full_name,
                'department',   f.department,
                'leave_date',   TO_CHAR(f.leave_date, 'DD.MM.YYYY'),
                'reason',       f.reason,
                'submitted_at', f.submitted_at
            ) ORDER BY f.submitted_at DESC
        ), '[]'::JSONB)
        INTO v_result
        FROM leave_forms f
        JOIN users u ON u.id = f.user_id;

    ELSIF p_type = 'status' THEN
        SELECT COALESCE(jsonb_agg(
            jsonb_build_object(
                'id',           r.id,
                'full_name',    u.full_name,
                'department',   r.department,
                'reason',       r.reason,
                'description',  r.description,
                'submitted_at', r.submitted_at
            ) ORDER BY r.submitted_at DESC
        ), '[]'::JSONB)
        INTO v_result
        FROM status_reports r
        JOIN users u ON u.id = r.user_id;

    ELSE
        RAISE EXCEPTION 'UCLER:Geçersiz form tipi: %', p_type;
    END IF;

    RETURN v_result;
END;
$$;

-- ============================================================
-- GRANT
-- ============================================================
GRANT EXECUTE ON FUNCTION
    worker_submit_overtime(TEXT, TEXT, TEXT, TEXT, TEXT),
    worker_submit_leave(TEXT, TEXT, TEXT, TEXT),
    worker_submit_status(TEXT, TEXT, TEXT, TEXT),
    admin_completed_operations(TEXT),
    admin_get_forms(TEXT, TEXT)
TO anon, authenticated;
