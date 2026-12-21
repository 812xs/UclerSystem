/** "v0.0.8" / "0.0.8" → [0,0,8] */
export const parseVersion = (v) => String(v || '').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);

/** a, b'den yeni mi? */
export function isNewerVersion(a, b) {
    const x = parseVersion(a);
    const y = parseVersion(b);
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
        const d = (x[i] || 0) - (y[i] || 0);
        if (d !== 0) return d > 0;
    }
    return false;
}
