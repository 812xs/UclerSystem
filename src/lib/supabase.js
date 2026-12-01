import { PostgrestClient } from '@supabase/postgrest-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
        'EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_ANON_KEY tanımlı değil (.env veya GitHub Secrets).'
    );
}

// Yalnızca RPC çağrılır: tablolara doğrudan erişim kapalıdır, Supabase Auth ve Realtime kullanılmaz.
// Oturum anahtarı sunucudaki app_sessions tablosunda tutulur (bkz. supabase/migrations).
// Not: tam supabase-js yerine postgrest-js kullanılır; realtime bağımlılığı (ws/zlib) Android'de paketlenemez.
export const supabase = new PostgrestClient(`${supabaseUrl.replace(/\/$/, '')}/rest/v1`, {
    headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
    },
});
