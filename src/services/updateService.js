import { Linking } from 'react-native';

const GITHUB_RELEASES_API = 'https://api.github.com/repos/812xs/UclerSystem/releases/latest';

/**
 * @param {string} v1
 * @param {string} v2
 * @returns {boolean}
 */
function isNewerVersion(v1, v2) {
    const parts1 = v1.replace(/^v/, '').split('.').map(Number);
    const parts2 = v2.replace(/^v/, '').split('.').map(Number);

    for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
        const a = parts1[i] ?? 0;
        const b = parts2[i] ?? 0;
        if (a > b) return true;
        if (a < b) return false;
    }
    return false;
}

/**
 * @param {string} currentVersion
 * @returns {Promise<{hasUpdate: boolean, latestVersion: string, downloadUrl: string} | null>}
 */
export async function checkForUpdate(currentVersion) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    try {
        const response = await fetch(GITHUB_RELEASES_API, {
            signal: controller.signal,
            headers: {
                Accept: 'application/vnd.github+json',
            },
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
            return null;
        }

        const release = await response.json();
        const latestVersion = release.tag_name;

        if (!latestVersion) {
            return null;
        }

        const apkAsset = release.assets?.find(
            (asset) => asset.name.endsWith('.apk')
        );

        const downloadUrl = apkAsset?.browser_download_url ?? release.html_url;

        const hasUpdate = isNewerVersion(latestVersion, currentVersion);

        return {
            hasUpdate,
            latestVersion,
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