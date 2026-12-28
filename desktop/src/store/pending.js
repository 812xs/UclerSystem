import { create } from 'zustand';
import { useEffect } from 'react';
import { rpcAuth } from '../lib/api';
import { useAuth } from './auth';

/** Yeni (incelenmemiş) form sayıları; anlık görünmesi için kısa aralıkla sorgulanır. */
export const usePending = create(() => ({ overtime: 0, leave: 0, status: 0, purchase: 0, total: 0, latest: null, loaded: false }));

const POLL_MS = 5000;
let listeners = new Set();
/** Yeni form geldiğinde çağrılır: fn(count). */
export const onNewForms = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

export async function refreshPending() {
  const { data } = await rpcAuth('mgmt_pending_forms');
  if (!data) return;
  const prev = usePending.getState();
  usePending.setState({ ...data, loaded: true });
  if (prev.loaded && (data.total > prev.total || (data.latest && data.latest !== prev.latest && data.total >= prev.total))) {
    listeners.forEach((fn) => fn(Math.max(1, data.total - prev.total)));
  }
}

/** Oturum açıkken sayıları düzenli yeniler (Sidebar içinde bir kez kullanılır). */
export function usePendingPoller() {
  const token = useAuth((s) => s.token);
  useEffect(() => {
    if (!token) return undefined;
    refreshPending();
    const t = setInterval(() => { if (!document.hidden) refreshPending(); }, POLL_MS);
    const vis = () => { if (!document.hidden) refreshPending(); };
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, [token]);
}
