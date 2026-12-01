CREATE TYPE user_role AS ENUM ('admin', 'worker');
CREATE TYPE operation_status AS ENUM ('in_progress', 'completed');

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role user_role NOT NULL DEFAULT 'worker',
    qr_token UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE machines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    qr_token UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE worker_machines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    worker_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    machine_id UUID NOT NULL REFERENCES machines(id) ON DELETE RESTRICT,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(worker_id, machine_id)
);

CREATE TABLE parts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    drawing_number TEXT NOT NULL,
    qr_token UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE part_operations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    part_id UUID NOT NULL REFERENCES parts(id) ON DELETE RESTRICT,
    worker_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    machine_id UUID NOT NULL REFERENCES machines(id) ON DELETE RESTRICT,
    status operation_status NOT NULL DEFAULT 'in_progress',
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_qr_token ON users(qr_token);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_machines_qr_token ON machines(qr_token);
CREATE INDEX idx_parts_qr_token ON parts(qr_token);
CREATE INDEX idx_worker_machines_worker_id ON worker_machines(worker_id);
CREATE INDEX idx_worker_machines_machine_id ON worker_machines(machine_id);
CREATE INDEX idx_part_operations_part_id ON part_operations(part_id);
CREATE INDEX idx_part_operations_status ON part_operations(status);
CREATE INDEX idx_part_operations_worker_id ON part_operations(worker_id);

CREATE OR REPLACE FUNCTION update_part_operation_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_part_operations_updated_at
    BEFORE UPDATE ON part_operations
    FOR EACH ROW
    EXECUTE FUNCTION update_part_operation_timestamp();

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE worker_machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE part_operations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "service_role_all_users" ON users FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_machines" ON machines FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_worker_machines" ON worker_machines FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_parts" ON parts FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_part_operations" ON part_operations FOR ALL TO service_role USING (true) WITH CHECK (true);
