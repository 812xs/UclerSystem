import { rpc } from '../lib/api';

/**
 * @param {string} password
 * @returns {Promise<{ data: { user: object, token: string } | null, error: string | null }>}
 */
export async function loginWithPassword(password) {
    const { data, error } = await rpc('app_login_password', { p_password: password, p_device: 'desktop' });
    if (error) return { data: null, error };
    if (!data) return { data: null, error: 'Geçersiz yanıt.' };

    if (!data.ok) {
        return { data: null, error: data.error ?? 'Giriş başarısız.' };
    }

    if (data.user?.role !== 'admin') {
        return { data: null, error: 'Bu panele erişim yetkiniz bulunmuyor.' };
    }

    return { data: { user: data.user, token: data.token }, error: null };
}

/**
 * @param {string} deviceToken
 * @returns {Promise<{ data: { user: object, token: string } | null, error: string | null }>}
 */
export async function loginWithDevice(deviceToken) {
    const { data, error } = await rpc('desktop_login_with_device', { p_device_token: deviceToken });
    if (error) return { data: null, error };
    if (!data) return { data: null, error: 'Geçersiz yanıt.' };

    if (!data.token || !data.user) {
        return { data: null, error: 'Sunucudan geçersiz yanıt alındı.' };
    }

    if (data.user.role !== 'admin') {
        return { data: null, error: 'Bu panele erişim yetkiniz bulunmuyor.' };
    }

    return { data: { user: data.user, token: data.token }, error: null };
}
