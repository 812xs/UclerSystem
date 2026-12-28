import assert from 'node:assert/strict';
import { parseQr, parseDeviceQr } from '../src/utils/qr.js';
import { formatDate, toIsoDate, fromIsoDate, timeAgo, roleRank, greeting, canUseMobilePanel } from '../src/utils/format.js';

const u = '6d02034c-2922-46ff-8af9-4905162b7200';
assert.deepEqual(parseQr(`UCLERQR:M:${u}`, 'M'), { token: u, error: null });
assert.match(parseQr(`UCLERQR:M:${u}`, 'P').error, /makina QR kodu/);
assert.match(parseQr('https://x.com', 'M').error, /sistemine ait değil/);
assert.match(parseQr(`UCLER:M:${u}`, 'M').error, /sistemine ait değil/);
const dev = 'UCLERQR:D:Windows:PC-1:' + 'a'.repeat(64);
assert.equal(parseDeviceQr(dev).text, dev);
assert.ok(parseDeviceQr('UCLERQR:D:Windows:PC:abc').error);
assert.match(parseDeviceQr(`UCLERQR:U:${u}`).error, /kullanıcı QR/);
assert.match(parseQr(dev, 'M').error, /cihaz QR/);
assert.equal(formatDate('2026-12-21'), '21 Aralık 2026');
assert.equal(toIsoDate(fromIsoDate('2026-01-05')), '2026-01-05');
assert.equal(timeAgo('2026-12-21T10:00:00Z', Date.parse('2026-12-21T12:10:00Z')), '2 sa önce');
assert.equal(roleRank('tech_office'), 100);
assert.deepEqual(['founder', 'developer', 'manager', 'tech_office', 'worker'].map(canUseMobilePanel), [true, true, true, false, false]);
assert.equal(greeting(new Date(2026, 0, 1, 9)), 'Günaydın');
console.log('utils tests OK');

import { isNewerVersion } from '../src/utils/version.js';
assert.equal(isNewerVersion('0.0.9', '0.0.8'), true);
assert.equal(isNewerVersion('v0.1.0', '0.0.9'), true);
assert.equal(isNewerVersion('0.0.8', '0.0.8'), false);
assert.equal(isNewerVersion('0.0.7', '0.0.8'), false);
assert.equal(isNewerVersion('1.0.0', '0.9.9'), true);
console.log('sürüm testleri geçti');
