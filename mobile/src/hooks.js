import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

/**
 * Ekrana her odaklanıldığında veriyi yükler; çekip yenileme için refresh sağlar.
 * loader: async () => ({ data, error })
 */
export function useLoad(loader, initial = null) {
    const [data, setData] = useState(initial);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const run = useCallback(async () => {
        const res = await loader();
        if (res.error) setError(res.error);
        else { setError(''); setData(res.data); }
        setLoading(false);
        setRefreshing(false);
    }, [loader]);

    useFocusEffect(useCallback(() => { run(); }, [run]));

    const refresh = useCallback(() => { setRefreshing(true); run(); }, [run]);
    return { data, error, loading, refreshing, refresh, reload: run, setData };
}
