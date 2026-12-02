import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

/**
 * @typedef {{ id: string, full_name: string, role: string }} User
 */

/**
 * @type {import('zustand').UseBoundStore<import('zustand').StoreApi<{
 *   user: User | null,
 *   token: string | null,
 *   signIn: (user: User, token: string) => void,
 *   signOut: () => void,
 * }>>}
 */
export const useAuthStore = create(
    persist(
        (set) => ({
            user: null,
            token: null,
            signIn: (user, token) => set({ user, token }),
            signOut: () => set({ user: null, token: null }),
        }),
        {
            name: 'ucler-desktop-auth',
            storage: createJSONStorage(() => localStorage),
        }
    )
);