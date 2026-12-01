import { create } from 'zustand';

/**
 * @typedef {Object} AuthUser
 * @property {string} id
 * @property {string} full_name
 * @property {'admin'|'worker'} role
 * @property {string} qr_token
 */

/**
 * @typedef {Object} AuthState
 * @property {AuthUser|null} user
 * @property {boolean} isAuthenticated
 * @property {(user: AuthUser) => void} setUser
 * @property {() => void} clearUser
 */

const useAuthStore = create((set) => ({
    user: null,
    isAuthenticated: false,

    setUser: (user) => set({ user, isAuthenticated: true }),

    clearUser: () => set({ user: null, isAuthenticated: false }),
}));

export default useAuthStore;