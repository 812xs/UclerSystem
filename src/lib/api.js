import useAuthStore from '../store/authStore';
import { supabase } from './supabase';

// Hatalı giriş sınırlaması için uygulama oturumuna özel rastgele cihaz kimliği.
export const DEVICE_ID = Math.random().toString(36).slice(2) + Date.now().toString(36);

function friendlyError(error) {
    const message = error?.message || '';
    if (message.startsWith('UCLER:')) return message.slice(6);
    if (/fetch|network|timeout/i.test(message)) {
        return 'Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin.';
    }
    return 'Beklenmeyen bir hata oluştu.';
}

/** Oturum gerektirmeyen RPC (giriş). */
export async function rpc(name, params = {}) {
    const { data, error } = await supabase.rpc(name, params);
    if (error) return { data: null, error: friendlyError(error) };
    return { data, error: null };
}

/** Oturum anahtarını otomatik ekleyen RPC. Oturum dolmuşsa kullanıcıyı çıkışa yönlendirir. */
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
