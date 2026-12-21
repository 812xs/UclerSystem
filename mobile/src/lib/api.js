import useAuthStore from '../store/authStore';
import { supabase, isConfigured } from './supabase';

// Hatalı giriş sınırlaması için oturuma özel rastgele cihaz kimliği.
export const DEVICE_ID = Math.random().toString(36).slice(2) + Date.now().toString(36);

export function friendlyError(error) {
    const message = error?.message || '';
    if (message.startsWith('UCLER:')) return message.slice(6);
    if (/fetch|network|timeout|failed/i.test(message)) {
        return 'Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin.';
    }
    return message ? `Sunucu hatası: ${message}` : 'Beklenmeyen bir hata oluştu.';
}

const NOT_CONFIGURED = 'Uygulama yapılandırılmamış (.env: EXPO_PUBLIC_SUPABASE_URL / ANON_KEY).';

/** Oturum gerektirmeyen RPC (giriş). */
export async function rpc(name, params = {}) {
    if (!isConfigured) return { data: null, error: NOT_CONFIGURED };
    try {
        const { data, error } = await supabase.rpc(name, params);
        if (error) return { data: null, error: friendlyError(error) };
        return { data, error: null };
    } catch (e) {
        return { data: null, error: friendlyError(e) };
    }
}

/** Oturum anahtarını (p_token) otomatik ekler; oturum dolmuşsa çıkış yapar. */
export async function rpcAuth(name, params = {}) {
    if (!isConfigured) return { data: null, error: NOT_CONFIGURED };
    const token = useAuthStore.getState().token;
    try {
        const { data, error } = await supabase.rpc(name, { p_token: token, ...params });
        if (error) {
            const message = friendlyError(error);
            if (message.startsWith('Oturum süresi doldu')) useAuthStore.getState().signOut(false);
            return { data: null, error: message };
        }
        return { data, error: null };
    } catch (e) {
        return { data: null, error: friendlyError(e) };
    }
}
