import { supabase } from '../lib/supabase';
import { hashPassword } from './authService';

/**
 * @param {string} fullName
 * @param {string} plainPassword
 * @returns {Promise<{data: object|null, error: string|null}>}
 */
export async function createWorker(fullName, plainPassword) {
    const trimmedName = fullName.trim();

    if (!trimmedName) {
        return { data: null, error: 'Ad soyad boş olamaz.' };
    }

    if (plainPassword.length < 6) {
        return { data: null, error: 'Şifre en az 6 karakter olmalıdır.' };
    }

    const { data: existing } = await supabase
        .from('users')
        .select('id')
        .eq('full_name', trimmedName)
        .maybeSingle();

    if (existing) {
        return { data: null, error: 'Bu ad soyad zaten kayıtlı.' };
    }

    const passwordHash = await hashPassword(plainPassword);

    const { data, error } = await supabase
        .from('users')
        .insert({ full_name: trimmedName, password_hash: passwordHash, role: 'worker' })
        .select('id, full_name, role, qr_token, created_at')
        .single();

    if (error) {
        return { data: null, error: 'İşçi oluşturulamadı.' };
    }

    return { data, error: null };
}

/**
 * @returns {Promise<{data: Array|null, error: string|null}>}
 */
export async function getAllWorkers() {
    const { data, error } = await supabase
        .from('users')
        .select('id, full_name, role, qr_token, created_at')
        .eq('role', 'worker')
        .order('created_at', { ascending: false });

    if (error) {
        return { data: null, error: 'İşçiler yüklenemedi.' };
    }

    return { data, error: null };
}

/**
 * @param {string} name
 * @returns {Promise<{data: object|null, error: string|null}>}
 */
export async function createMachine(name) {
    const trimmedName = name.trim();

    if (!trimmedName) {
        return { data: null, error: 'Makina adı boş olamaz.' };
    }

    const { data, error } = await supabase
        .from('machines')
        .insert({ name: trimmedName })
        .select('id, name, qr_token, created_at')
        .single();

    if (error) {
        return { data: null, error: 'Makina oluşturulamadı.' };
    }

    return { data, error: null };
}

/**
 * @returns {Promise<{data: Array|null, error: string|null}>}
 */
export async function getAllMachines() {
    const { data, error } = await supabase
        .from('machines')
        .select('id, name, qr_token, created_at')
        .order('created_at', { ascending: false });

    if (error) {
        return { data: null, error: 'Makinalar yüklenemedi.' };
    }

    return { data, error: null };
}

/**
 * @param {string} name
 * @param {string} drawingNumber
 * @returns {Promise<{data: object|null, error: string|null}>}
 */
export async function createPart(name, drawingNumber) {
    const trimmedName = name.trim();
    const trimmedDrawing = drawingNumber.trim();

    if (!trimmedName) {
        return { data: null, error: 'Parça adı boş olamaz.' };
    }

    if (!trimmedDrawing) {
        return { data: null, error: 'Resim numarası boş olamaz.' };
    }

    const { data, error } = await supabase
        .from('parts')
        .insert({ name: trimmedName, drawing_number: trimmedDrawing })
        .select('id, name, drawing_number, qr_token, created_at')
        .single();

    if (error) {
        return { data: null, error: 'Parça oluşturulamadı.' };
    }

    return { data, error: null };
}

/**
 * @returns {Promise<{data: Array|null, error: string|null}>}
 */
export async function getAllParts() {
    const { data, error } = await supabase
        .from('parts')
        .select('id, name, drawing_number, qr_token, created_at')
        .order('created_at', { ascending: false });

    if (error) {
        return { data: null, error: 'Parçalar yüklenemedi.' };
    }

    return { data, error: null };
}

/**
 * @returns {Promise<{data: Array|null, error: string|null}>}
 */
export async function getActiveOperations() {
    const { data, error } = await supabase
        .from('part_operations')
        .select('id, status, started_at, updated_at, parts(id, name, drawing_number), users(id, full_name), machines(id, name)')
        .eq('status', 'in_progress')
        .order('updated_at', { ascending: false });

    if (error) {
        return { data: null, error: 'Aktif işlemler yüklenemedi.' };
    }

    return { data, error: null };
}