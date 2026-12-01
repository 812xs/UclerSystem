import { supabase } from '../lib/supabase';

/**
 * @param {string} workerId
 * @returns {Promise<{data: Array|null, error: string|null}>}
 */
export async function getWorkerMachines(workerId) {
    const { data, error } = await supabase
        .from('worker_machines')
        .select('id, assigned_at, machines(id, name, qr_token)')
        .eq('worker_id', workerId)
        .order('assigned_at', { ascending: false });

    if (error) {
        return { data: null, error: 'Makinalar yüklenemedi.' };
    }

    return { data, error: null };
}

/**
 * @param {string} workerId
 * @param {string} machineQrToken
 * @returns {Promise<{data: object|null, error: string|null}>}
 */
export async function assignMachineToWorker(workerId, machineQrToken) {
    const { data: machine, error: machineError } = await supabase
        .from('machines')
        .select('id, name')
        .eq('qr_token', machineQrToken)
        .single();

    if (machineError || !machine) {
        return { data: null, error: 'Geçersiz makina QR kodu.' };
    }

    const { data: existing } = await supabase
        .from('worker_machines')
        .select('id')
        .eq('worker_id', workerId)
        .eq('machine_id', machine.id)
        .maybeSingle();

    if (existing) {
        return { data: null, error: 'Bu makina zaten hesabınıza ekli.' };
    }

    const { data, error } = await supabase
        .from('worker_machines')
        .insert({ worker_id: workerId, machine_id: machine.id })
        .select('id, assigned_at, machines(id, name, qr_token)')
        .single();

    if (error) {
        return { data: null, error: 'Makina eklenemedi.' };
    }

    return { data, error: null };
}

/**
 * @param {string} partQrToken
 * @returns {Promise<{data: object|null, error: string|null}>}
 */
export async function getPartByQrToken(partQrToken) {
    const { data, error } = await supabase
        .from('parts')
        .select('id, name, drawing_number, qr_token')
        .eq('qr_token', partQrToken)
        .single();

    if (error || !data) {
        return { data: null, error: 'Geçersiz parça QR kodu.' };
    }

    return { data, error: null };
}

/**
 * @param {string} partId
 * @returns {Promise<{data: object|null, error: string|null}>}
 */
export async function getActiveOperation(partId) {
    const { data, error } = await supabase
        .from('part_operations')
        .select('id, status, started_at, updated_at, users(id, full_name), machines(id, name)')
        .eq('part_id', partId)
        .eq('status', 'in_progress')
        .maybeSingle();

    if (error) {
        return { data: null, error: 'İşlem durumu sorgulanamadı.' };
    }

    return { data, error: null };
}

/**
 * @param {string} partId
 * @param {string} workerId
 * @param {string} machineId
 * @returns {Promise<{data: object|null, error: string|null}>}
 */
export async function startOrContinueOperation(partId, workerId, machineId) {
    const { data: existing, error: queryError } = await supabase
        .from('part_operations')
        .select('id')
        .eq('part_id', partId)
        .eq('status', 'in_progress')
        .maybeSingle();

    if (queryError) {
        return { data: null, error: 'İşlem başlatılamadı.' };
    }

    if (existing) {
        const { data, error } = await supabase
            .from('part_operations')
            .update({ worker_id: workerId, machine_id: machineId })
            .eq('id', existing.id)
            .select('id, status, started_at, updated_at')
            .single();

        if (error) {
            return { data: null, error: 'İşlem güncellenemedi.' };
        }

        return { data: { ...data, isNew: false }, error: null };
    }

    const { data, error } = await supabase
        .from('part_operations')
        .insert({ part_id: partId, worker_id: workerId, machine_id: machineId, status: 'in_progress' })
        .select('id, status, started_at, updated_at')
        .single();

    if (error) {
        return { data: null, error: 'İşlem başlatılamadı.' };
    }

    return { data: { ...data, isNew: true }, error: null };
}