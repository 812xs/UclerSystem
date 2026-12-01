-- worker_active_operations: Çalışanın aktif işlemlerini döner
CREATE OR REPLACE FUNCTION worker_active_operations()
RETURNS TABLE (
    id          uuid,
    part_id     uuid,
    part_name   text,
    machine_id  uuid,
    machine_name text,
    last_action text,
    updated_at  timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_worker_id uuid;
BEGIN
    SELECT id INTO v_worker_id
    FROM workers
    WHERE auth_user_id = auth.uid();

    IF v_worker_id IS NULL THEN
        RAISE EXCEPTION 'WORKER_NOT_FOUND';
    END IF;

    RETURN QUERY
    SELECT
        o.id,
        o.part_id,
        p.name   AS part_name,
        o.machine_id,
        m.name   AS machine_name,
        o.last_action,
        o.updated_at
    FROM operations o
    JOIN parts    p ON p.id = o.part_id
    JOIN machines m ON m.id = o.machine_id
    WHERE o.worker_id = v_worker_id
      AND o.status = 'active'
    ORDER BY o.updated_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION worker_active_operations() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION worker_active_operations() TO authenticated;

-- admin_part_route: Bir parçanın tüm işlem geçmişini döner
CREATE OR REPLACE FUNCTION admin_part_route(p_part_id uuid)
RETURNS TABLE (
    id           uuid,
    worker_name  text,
    machine_name text,
    action       text,
    created_at   timestamptz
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
        ol.id,
        w.full_name  AS worker_name,
        m.name       AS machine_name,
        ol.action,
        ol.created_at
    FROM operation_logs ol
    JOIN workers  w ON w.id = ol.worker_id
    JOIN machines m ON m.id = ol.machine_id
    WHERE ol.part_id = p_part_id
    ORDER BY ol.created_at ASC;
END;
$$;

REVOKE ALL ON FUNCTION admin_part_route(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION admin_part_route(uuid) TO authenticated;
