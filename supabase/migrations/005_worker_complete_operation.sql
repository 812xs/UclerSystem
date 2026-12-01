-- worker_complete_operation: Çalışan aktif işlemini tamamlar
-- operations tablosunda status = 'completed' yapar
-- operation_logs tablosuna 'complete' action kaydı ekler
CREATE OR REPLACE FUNCTION worker_complete_operation(p_operation_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_worker_id  uuid;
    v_part_id    uuid;
    v_machine_id uuid;
    v_part_name  text;
BEGIN
    SELECT id INTO v_worker_id
    FROM workers
    WHERE auth_user_id = auth.uid();

    IF v_worker_id IS NULL THEN
        RAISE EXCEPTION 'WORKER_NOT_FOUND';
    END IF;

    SELECT o.part_id, o.machine_id, p.name
    INTO v_part_id, v_machine_id, v_part_name
    FROM operations o
    JOIN parts p ON p.id = o.part_id
    WHERE o.id = p_operation_id
      AND o.worker_id = v_worker_id
      AND o.status = 'active';

    IF v_part_id IS NULL THEN
        RAISE EXCEPTION 'OPERATION_NOT_FOUND';
    END IF;

    UPDATE operations
    SET status     = 'completed',
        updated_at = now()
    WHERE id = p_operation_id;

    INSERT INTO operation_logs (operation_id, part_id, worker_id, machine_id, action)
    VALUES (p_operation_id, v_part_id, v_worker_id, v_machine_id, 'complete');

    RETURN jsonb_build_object(
        'operation_id', p_operation_id,
        'part_name',    v_part_name
    );
END;
$$;

REVOKE ALL ON FUNCTION worker_complete_operation(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION worker_complete_operation(uuid) TO authenticated;