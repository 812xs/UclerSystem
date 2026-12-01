import { create } from 'zustand';

import { supabase } from '../lib/supabase';

/**
 * @typedef {Object} AuthUser
 * @property {string} id
 * @property {string} full_name
 * @property {'admin'|'worker'} role
 */

const useAuthStore = create((set, get) => ({
    /** @type {AuthUser|null} */
    user: null,
    /** Sunucu tarafında doğrulanan oturum anahtarı (yalnızca bellekte tutulur). */
    token: null,
    isAuthenticated: false,

    setSession: ({ token, user }) => set({ token, user, isAuthenticated: true }),

    signOut: () => {
        const { token } = get();
        set({ user: null, token: null, isAuthenticated: false });
        if (token) {
            supabase.rpc('app_logout', { p_token: token }).then(
                () => {},
                () => {}
            );
        }
    },
}));

export default useAuthStore;
