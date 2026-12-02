import { supabase } from './supabase';
import { useAuthStore } from '../store/authStore';

function friendlyError(error) {
    const message = error?.message || error?.details || error?.hint || JSON.stringify(error) || '';
    if (message.startsWith('UCLER:')) return message.slice(6).trim();
    if (/fetch|network|timeout/i.test(message)) {
        return 'Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin.';
    }
    if (message) return message;
    return 'Beklenmeyen bir hata oluştu.';
}

/**
 * Oturum gerektirmeyen RPC.
 * @param {string} name
 * @param {Record<string, unknown>} params
 */
export async function rpc(name, params = {}) {
    const { data, error } = await supabase.rpc(name, params);
    if (error) return { data: null, error: friendlyError(error) };
    return { data, error: null };
}

/**
 * Oturum anahtarını otomatik ekleyen RPC.
 * @param {string} name
 * @param {Record<string, unknown>} params
 */
export async function rpcAuth(name, params = {}) {
    const token = useAuthStore.getState().token;
    const { data, error } = await supabase.rpc(name, { p_token: token, ...params });
    if (error) {
        const message = friendlyError(error);
        if (message.startsWith('Oturum süresi doldu')) {
            useAuthStore.getState().signOut();
        }
        return { data: null, error: message };
    }
    return { data, error: null };
}