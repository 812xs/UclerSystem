import { create } from 'zustand';

const KEY = 'ucler.session';
function load() {
  try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; }
}

export const useAuth = create((set, get) => ({
  user: load().user || null,
  token: load().token || null,
  skipAuto: false, // çıkıştan sonra cihaz otomatik girişini bir kez atla
  signIn: (user, token) => {
    sessionStorage.setItem(KEY, JSON.stringify({ user, token }));
    set({ user, token, skipAuto: false });
  },
  signOut: (explicit = true) => {
    sessionStorage.removeItem(KEY);
    set({ user: null, token: null, skipAuto: explicit });
  },
}));
