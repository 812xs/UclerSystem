// Bağımlılıksız PNG üretici: marka mavisi zemin + beyaz QR benzeri işaret. Gerçek logo ile değiştirin.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
function crc32(buf) { let c, crc = ~0; for (const b of buf) { c = (crc ^ b) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; } return ~crc >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); }
function png(size, pixel) {
    const raw = Buffer.alloc((size * 4 + 1) * size);
    for (let y = 0; y < size; y++) { raw[y * (size * 4 + 1)] = 0; for (let x = 0; x < size; x++) { const [r, g, b, a] = pixel(x / size, y / size); const o = y * (size * 4 + 1) + 1 + x * 4; raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; raw[o + 3] = a; } }
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const BLUE = [22, 119, 255, 255], WHITE = [255, 255, 255, 255], CLEAR = [0, 0, 0, 0];
// 3 köşe karesi + orta noktalar (QR ima eden basit işaret); s: işaretin kapladığı oran
function mark(u, v, s) {
    const x = (u - (1 - s) / 2) / s, y = (v - (1 - s) / 2) / s;
    if (x < 0 || x > 1 || y < 0 || y > 1) return false;
    const sq = (cx, cy) => { const dx = Math.abs(x - cx), dy = Math.abs(y - cy); const outer = dx < 0.17 && dy < 0.17; const inner = dx < 0.08 && dy < 0.08; return outer && !inner || (dx < 0.04 && dy < 0.04); };
    const dots = (x > 0.55 && y > 0.55 && x < 0.95 && y < 0.95 && (Math.floor(x * 10) + Math.floor(y * 10)) % 2 === 0);
    return sq(0.2, 0.2) || sq(0.8, 0.2) || sq(0.2, 0.8) || dots;
}
writeFileSync('assets/icon.png', png(1024, (u, v) => (mark(u, v, 0.6) ? WHITE : BLUE)));
writeFileSync('assets/adaptive-icon.png', png(1024, (u, v) => (mark(u, v, 0.42) ? WHITE : CLEAR)));
writeFileSync('assets/splash-icon.png', png(512, (u, v) => (mark(u, v, 0.7) ? WHITE : CLEAR)));
console.log('assets yazıldı');
