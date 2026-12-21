// QR içerikleri tür öneklidir: UCLERQR:<U|M|P>:<uuid>. Cihaz QR'ı: UCLERQR:D:<platform>:<ad>:<64 hex>
const NAMES = { U: 'kullanıcı', M: 'makina', P: 'parça', D: 'cihaz' };
const PATTERN = /^UCLERQR:([UMP]):([0-9a-fA-F-]{36})$/;
const DEVICE_PATTERN = /^UCLERQR:D:[A-Za-z0-9_.-]{1,20}:[A-Za-z0-9_.-]{1,60}:[0-9a-f]{64}$/;

/**
 * @param {string} data okunan QR içeriği
 * @param {'U'|'M'|'P'} expected beklenen tür
 * @returns {{token: string|null, error: string|null}} token = yalnızca uuid
 */
export function parseQr(data, expected) {
    const text = String(data || '').trim();
    const match = PATTERN.exec(text);
    if (!match) {
        const dev = /^UCLERQR:D:/.test(text);
        if (dev && expected !== 'D') {
            return { token: null, error: `Bu bir cihaz QR kodu. Lütfen ${NAMES[expected]} QR kodu okutun.` };
        }
        return { token: null, error: 'Bu QR kod Üçler Makina sistemine ait değil.' };
    }
    if (match[1] !== expected) {
        return {
            token: null,
            error: `Bu bir ${NAMES[match[1]]} QR kodu. Lütfen ${NAMES[expected]} QR kodu okutun.`,
        };
    }
    return { token: match[2].toLowerCase(), error: null };
}

/** Masaüstü cihaz QR'ı: sunucuya tam metin gönderilir. */
export function parseDeviceQr(data) {
    const text = String(data || '').trim();
    if (DEVICE_PATTERN.test(text)) return { text, error: null };
    if (PATTERN.test(text)) {
        const kind = NAMES[PATTERN.exec(text)[1]];
        return { text: null, error: `Bu bir ${kind} QR kodu. Masaüstü giriş ekranındaki QR kodu okutun.` };
    }
    return { text: null, error: 'Geçersiz QR. Masaüstü giriş ekranındaki QR kodu okutun.' };
}
