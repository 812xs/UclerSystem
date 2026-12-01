import * as Crypto from 'expo-crypto';

import { supabase } from '../lib/supabase';

/**
 * @param {string} fullName
 * @param {string} plainPassword
 * @returns {Promise<string>}
 */
export async function hashPassword(plainPassword) {
    const digest = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        plainPassword
    );
    return digest;
}

/**
 * @param {string} fullName
 * @param {string} plainPassword
 * @returns {Promise<{data: object|null, error: string|null}>}
 */
export async function loginWithPassword(fullName, plainPassword) {
    const passwordHash = await hashPassword(plainPassword);

    const { data, error } = await supabase
        .from('users')
        .select('id, full_name, role, qr_token')
        .eq('full_name', fullName)
        .eq('password_hash', passwordHash)
        .single();

    if (error || !data) {
        return { data: null, error: 'Ad soyad veya şifre hatalı.' };
    }

    return { data, error: null };
}

/**
 * @param {string} qrToken
 * @returns {Promise<{data: object|null, error: string|null}>}
 */
export async function loginWithQrToken(qrToken) {
    const { data, error } = await supabase
        .from('users')
        .select('id, full_name, role, qr_token')
        .eq('qr_token', qrToken)
        .single();

    if (error || !data) {
        return { data: null, error: 'Geçersiz QR kod.' };
    }

    return { data, error: null };
}