import { PostgrestClient } from '@supabase/postgrest-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

// Yalnızca RPC çağrılır; tablolara doğrudan erişim sunucuda kapalıdır.
// Tam supabase-js yerine postgrest-js kullanılır (realtime bağımlılığı mobilde sorun çıkarır).
export const supabase = new PostgrestClient(`${(url || 'http://invalid.local').replace(/\/$/, '')}/rest/v1`, {
    headers: { apikey: anon || '', Authorization: `Bearer ${anon || ''}` },
});

export const isConfigured = Boolean(url && anon);
