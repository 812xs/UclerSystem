// QR içerikleri tür öneklidir: işçi, makina ve parça kodları birbirine karışmaz.
const NAMES = { U: 'Çalışan', M: 'makina', P: 'parça' };
const PATTERN = /^UCLER:([UMP]):([0-9a-fA-F-]{36})$/;

/**
 * @param {string} data okunan QR içeriği
 * @param {'U'|'M'|'P'} expected beklenen tür
 * @returns {{token: string|null, error: string|null}}
 */
export function parseQr(data, expected) {
    const match = PATTERN.exec(String(data || '').trim());
    if (!match) {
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
