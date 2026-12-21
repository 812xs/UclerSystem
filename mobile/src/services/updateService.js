import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { GITHUB_REPO } from '../config';
import { isNewerVersion } from '../utils/version';

export const currentVersion = Constants.expoConfig?.version || '0.0.0';

/** GitHub'daki son yayını denetler. Android'de APK bağlantısını döner. Hata/yok → null. */
export async function checkForUpdate() {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 10000);
    try {
        const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, {
            signal: ctl.signal,
            headers: { Accept: 'application/vnd.github+json' },
        });
        if (!res.ok) return null;
        const rel = await res.json();
        const latest = String(rel.tag_name || '').replace(/^v/i, '');
        if (!latest || !isNewerVersion(latest, currentVersion)) return null;
        const apk = (rel.assets || []).find((a) => /\.apk$/i.test(a.name));
        return {
            version: latest,
            url: Platform.OS === 'android' && apk ? apk.browser_download_url : rel.html_url,
            notes: rel.body || '',
        };
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}
