import { create } from 'zustand';

import { supabase } from '../lib/supabase';
import { showToast } from '../components/Toast';

/**
 * @typedef {Object} AuthUser
 * @property {string} id
 * @property {string} full_name
 * @property {'admin'|'worker'} role
 */

const useAuthStore = create((set, get) => ({
    /** @type {AuthUser|null} */
    user: null,
    token: null,
    isAuthenticated: false,

    setSession: ({ token, user }) => {
        set({ token, user, isAuthenticated: true });
        showToast(`Hoş geldin, ${user.full_name}!`, 'success');
    },

    signOut: () => {
        const { token, user } = get();
        set({ user: null, token: null, isAuthenticated: false });
        showToast('Oturumunuz kapatıldı.', 'info');
        if (token) {
            supabase.rpc('app_logout', { p_token: token }).then(
                () => {},
                () => {}
            );
        }
    },
}));

export default useAuthStore;
