import { DEVICE_ID, rpc } from '../lib/api';
import { parseQr } from '../utils/qr';

function unpack({ data, error }) {
    if (error) return { data: null, error };
    if (!data?.ok) return { data: null, error: data?.error || 'Giriş yapılamadı.' };
    return { data: { token: data.token, user: data.user }, error: null };
}

/** Yalnızca şifre ile giriş (ad soyad sorulmaz). */
export async function loginWithPassword(password) {
    return unpack(await rpc('app_login_password', { p_password: password, p_device: DEVICE_ID }));
}

/** Çalışana özel sabit QR kod ile giriş. */
export async function loginWithQr(qrData) {
    const { token, error } = parseQr(qrData, 'U');
    if (error) return { data: null, error };
    return unpack(await rpc('app_login_qr', { p_qr: token }));
}
