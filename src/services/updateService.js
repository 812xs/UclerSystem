import { Linking } from 'react-native';
import appJson from '../../app.json';

const GITHUB_RELEASES_API = 'https://api.github.com/repos/812xs/UclerSystem/releases/latest';

/**
 * Semantic versiyonu karşılaştırır.
 * v1 > v2 ise true döner.
 * @param {string} v1
 * @param {string} v2
 * @returns {boolean}
 */
function isNewerVersion(v1, v2) {
    const normalize = (v) => v.replace(/^v/, '').split('.').map(Number);
    const parts1 = normalize(v1);
    const parts2 = normalize(v2);

    for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
        const a = parts1[i] ?? 0;
        const b = parts2[i] ?? 0;
        if (a > b) return true;
        if (a < b) return false;
    }
    return false;
}

/**
 * @returns {Promise<{hasUpdate: boolean, latestVersion: string, downloadUrl: string} | null>}
 */
export async function checkForUpdate() {
    const currentVersion = appJson.expo.version;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
        const response = await fetch(GITHUB_RELEASES_API, {
            signal: controller.signal,
            headers: {
                Accept: 'application/vnd.github+json',
                'X-GitHub-Api-Version': '2022-11-28',
            },
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
            return null;
        }

        const release = await response.json();
        const latestVersion = release.tag_name;

        if (!latestVersion || release.draft || release.prerelease) {
            return null;
        }

        const apkAsset = release.assets?.find((asset) => asset.name.endsWith('.apk'));
        const downloadUrl = apkAsset?.browser_download_url ?? release.html_url;
        const hasUpdate = isNewerVersion(latestVersion, currentVersion);

        return {
            hasUpdate,
            latestVersion,
            currentVersion,
            downloadUrl,
        };
    } catch {
        clearTimeout(timeoutId);
        return null;
    }
}

/**
 * @param {string} url
 */
export async function openDownloadUrl(url) {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
        await Linking.openURL(url);
    }
}
