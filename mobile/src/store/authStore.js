import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { supabase, isConfigured } from '../lib/supabase';

const KEY = 'ucler_qr_session';

const useAuthStore = create((set, get) => ({
    token: null,
    user: null,
    ready: false, // kayıtlı oturum okundu mu

    /** Açılışta güvenli depodan oturumu yükler. */
    async restore() {
        try {
            const raw = await SecureStore.getItemAsync(KEY);
            if (raw) {
                const { token, user } = JSON.parse(raw);
                if (token && user) set({ token, user });
            }
        } catch {
            // okunamazsa giriş ekranına düşer
        }
        set({ ready: true });
    },

    async signIn(user, token) {
        set({ user, token });
        try {
            await SecureStore.setItemAsync(KEY, JSON.stringify({ token, user }));
        } catch {
            // saklanamazsa oturum yalnızca bellekte kalır
        }
    },

    setUser(user) {
        const { token } = get();
        set({ user });
        SecureStore.setItemAsync(KEY, JSON.stringify({ token, user })).catch(() => {});
    },

    /** @param {boolean} notifyServer sunucudaki oturumu da kapat */
    async signOut(notifyServer = true) {
        const { token } = get();
        set({ user: null, token: null });
        SecureStore.deleteItemAsync(KEY).catch(() => {});
        if (notifyServer && token) {
            try {
                if (isConfigured) await supabase.rpc('app_logout', { p_token: token });
            } catch {
                // sunucuya ulaşılamasa da yerel oturum kapatıldı
            }
        }
    },
}));

export default useAuthStore;
