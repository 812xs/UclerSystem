// Kullanım: node scripts/set-version.mjs 0.0.8
// Tek sürüm kaynağı: version.json. Mobil (app.json, package.json) ve masaüstü (package.json)
// sürümlerini buna eşitler. Android versionCode = major*10000 + minor*100 + patch.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const version = (process.argv[2] || JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8')).version).replace(/^v/, '');
const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
if (!m) { console.error(`Geçersiz sürüm: ${version} (örn. 0.0.8)`); process.exit(1); }
const [major, minor, patch] = m.slice(1).map(Number);
const code = major * 10000 + minor * 100 + patch;

const edit = (rel, fn) => {
  const p = path.join(root, rel);
  const json = JSON.parse(fs.readFileSync(p, 'utf8'));
  fn(json);
  fs.writeFileSync(p, JSON.stringify(json, null, 2) + '\n');
};

edit('version.json', (j) => { j.version = version; });
edit('mobile/app.json', (j) => {
  j.expo.version = version;
  j.expo.android = { ...j.expo.android, versionCode: code };
  j.expo.ios = { ...j.expo.ios, buildNumber: String(code) };
});
edit('mobile/package.json', (j) => { j.version = version; });
edit('desktop/package.json', (j) => { j.version = version; });
console.log(`Sürüm ${version} (versionCode ${code}) uygulandı.`);
