import { create } from 'zustand';
import { getPendingCounts } from '../services/api';

/** Yönetim sekmesi rozeti: incelenmeyi bekleyen form sayıları. */
const usePendingStore = create(() => ({ overtime: 0, leave: 0, status: 0, purchase: 0, total: 0 }));

export async function refreshPending() {
    const { data } = await getPendingCounts();
    if (data) usePendingStore.setState(data);
}

export default usePendingStore;
