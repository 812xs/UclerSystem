// Sonraki yayın sürümünü belirler ve version.json'u günceller.
//   node scripts/next-version.mjs [auto|patch|minor|major|<x.y.z>]
// auto (varsayılan): version.json'daki sürümün "v<sürüm>" etiketi henüz yoksa o sürüm yayınlanır
//                    (ilk yayın 0.0.8); varsa patch bir artırılır.
// Çıktı: GITHUB_OUTPUT'a version=<sürüm>; ayrıca stdout'a yazar.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'version.json');
const mode = (process.argv[2] || 'auto').trim() || 'auto';
const current = JSON.parse(fs.readFileSync(file, 'utf8')).version;

const tags = new Set(execSync('git tag -l "v*"', { cwd: root, encoding: 'utf8' }).split(/\r?\n/).filter(Boolean));
const parse = (v) => { const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v); if (!m) throw new Error(`Geçersiz sürüm: ${v}`); return m.slice(1).map(Number); };
const bump = (v, kind) => {
  const [a, b, c] = parse(v);
  return kind === 'major' ? `${a + 1}.0.0` : kind === 'minor' ? `${a}.${b + 1}.0` : `${a}.${b}.${c + 1}`;
};

let next;
if (/^v?\d+\.\d+\.\d+$/.test(mode)) next = mode.replace(/^v/, '');
else if (mode === 'major' || mode === 'minor' || mode === 'patch') next = bump(current, mode);
else next = tags.has(`v${current}`) ? bump(current, 'patch') : current;

while (tags.has(`v${next}`)) next = bump(next, 'patch'); // çakışma olmasın

fs.writeFileSync(file, JSON.stringify({ version: next }, null, 2) + '\n');
console.log(next);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `version=${next}\n`);
