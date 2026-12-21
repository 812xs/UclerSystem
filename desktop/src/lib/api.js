import { PostgrestClient } from '@supabase/postgrest-js';
import { useAuth } from '../store/auth';

const url = import.meta.env.VITE_SUPABASE_URL;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isConfigured = !!(url && anon && !url.includes('YOUR-PROJECT'));

// Yalnızca RPC; tablolara doğrudan erişim kapalıdır.
const client = isConfigured
  ? new PostgrestClient(`${url.replace(/\/$/, '')}/rest/v1`, {
      headers: { apikey: anon, Authorization: `Bearer ${anon}` },
    })
  : null;

export const DEVICE_ID = Math.random().toString(36).slice(2) + Date.now().toString(36);

export function friendlyError(error) {
  const m = error?.message || '';
  if (m.startsWith('UCLER:')) return m.slice(6);
  if (/fetch|network|timeout|Failed to/i.test(m)) return 'Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin.';
  return m ? `Sunucu hatası: ${m}` : 'Beklenmeyen bir hata oluştu.';
}

/** Oturumsuz RPC (giriş). */
export async function rpc(name, params = {}) {
  if (!client) return { data: null, error: 'Sunucu ayarı eksik: .env dosyasında VITE_SUPABASE_URL ve VITE_SUPABASE_ANON_KEY tanımlayın.' };
  try {
    const { data, error } = await client.rpc(name, params);
    if (error) return { data: null, error: friendlyError(error) };
    return { data, error: null };
  } catch (e) {
    return { data: null, error: friendlyError(e) };
  }
}

/** Oturum anahtarını ekler; oturum dolduysa çıkış yapar. */
export async function rpcAuth(name, params = {}) {
  const token = useAuth.getState().token;
  const res = await rpc(name, { p_token: token, ...params });
  if (res.error && res.error.startsWith('Oturum süresi doldu')) useAuth.getState().signOut(false);
  return res;
}

// Giriş
export const loginPassword = (password) =>
  rpc('app_login_password', { p_password: password, p_device: DEVICE_ID, p_client: 'desktop' });
export const loginDevice = (code, secret) =>
  rpc('desktop_login_with_device', { p_pair_code: code, p_secret: secret || null });
export const logout = (token) => rpc('app_logout', { p_token: token });
