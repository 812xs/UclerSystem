import { rpc } from '../lib/api';

/**
 * @param {string} password
 * @returns {Promise<{ data: { user: object, token: string } | null, error: string | null }>}
 */
export async function loginWithPassword(password) {
    const { data, error } = await rpc('worker_login', { p_password: password });
    if (error) return { data: null, error };
    if (!data) return { data: null, error: 'Geçersiz yanıt.' };

    if (data.role !== 'admin') {
        return { data: null, error: 'Bu panele erişim yetkiniz bulunmuyor.' };
    }

    return { data: { user: data, token: data.session_token }, error: null };
}