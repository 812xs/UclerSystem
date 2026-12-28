'use strict';
// Ortak alandaki teknik resimlerin dizini ve güvenli okuma (yalnızca kök klasörün altı, salt okunur).
const fs = require('fs');
const path = require('path');
const { searchFiles } = require('./search.cjs');

const DEFAULT_ROOT = '\\\\192.168.1.3\\OrtakAlan\\ALMANYA';
const EXT = /\.(pdf|png|jpe?g|webp|gif|bmp|tiff?)$/i;
const MAX_BYTES = 40 * 1024 * 1024;
const STALE_MS = 24 * 60 * 60 * 1000;

function createShare({ dir, notify }) {
  const cfgFile = path.join(dir, 'share.json');
  const indexFile = path.join(dir, 'share-index.json');
  const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

  let root = readJson(cfgFile)?.root || DEFAULT_ROOT;
  let index = null; // {root, at, files}
  let scanning = null; // {files}
  let error = '';
  let loaded = false;

  const load = () => {
    if (loaded) return;
    loaded = true;
    const saved = readJson(indexFile);
    if (saved && saved.root === root) index = saved;
  };

  const status = () => ({
    root, error, scanning: !!scanning,
    count: index ? index.files.length : scanning ? scanning.files.length : 0,
    at: index?.at || null,
  });

  async function scan() {
    if (scanning) return;
    const mine = { files: [], root };
    scanning = mine;
    error = '';
    notify(status());
    try {
      await fs.promises.access(mine.root);
      const queue = [''];
      let active = 0;
      let last = Date.now();
      await new Promise((resolve) => {
        const next = () => {
          if (scanning !== mine) return resolve();
          if (!queue.length && !active) return resolve();
          while (active < 12 && queue.length) {
            const rel = queue.pop();
            active += 1;
            fs.promises.readdir(path.join(mine.root, rel), { withFileTypes: true })
              .then((entries) => {
                for (const e of entries) {
                  const child = rel ? `${rel}\\${e.name}` : e.name;
                  if (e.isDirectory()) queue.push(child);
                  else if (EXT.test(e.name) && !e.name.startsWith('~')) mine.files.push(child);
                }
              })
              .catch(() => {}) // erişilemeyen klasör atlanır
              .finally(() => {
                active -= 1;
                if (Date.now() - last > 1500) { last = Date.now(); notify(status()); }
                next();
              });
          }
          return undefined;
        };
        next();
      });
      if (scanning !== mine) return;
      index = { root: mine.root, at: Date.now(), files: mine.files };
      fs.mkdirSync(dir, { recursive: true });
      await fs.promises.writeFile(indexFile, JSON.stringify(index));
    } catch {
      error = `Ortak alana erişilemiyor: ${mine.root}`;
    } finally {
      if (scanning === mine) scanning = null;
      notify(status());
    }
  }

  return {
    status: () => { load(); return status(); },
    rescan: () => { load(); scan(); return status(); },
    /** Açılışta: dizin yoksa veya eskiyse arka planda hazırla. */
    warm: () => { load(); if (!index || Date.now() - index.at > STALE_MS) scan(); },
    setRoot(next) {
      root = next;
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(cfgFile, JSON.stringify({ root }));
      index = null; scanning = null; loaded = true;
      scan();
      return status();
    },
    search(query) {
      load();
      if (!index || Date.now() - index.at > STALE_MS) scan();
      const files = index ? index.files : scanning ? scanning.files : [];
      return { ...searchFiles(files, query), status: status() };
    },
    async read(rel) {
      const base = path.resolve(root);
      const full = path.resolve(base, String(rel));
      const inside = path.relative(base, full);
      if (!inside || inside.startsWith('..') || path.isAbsolute(inside) || !EXT.test(full)) throw new Error('Geçersiz dosya yolu.');
      const st = await fs.promises.stat(full);
      if (st.size > MAX_BYTES) throw new Error('Dosya çok büyük (40 MB üstü).');
      return fs.promises.readFile(full);
    },
  };
}

module.exports = { createShare };
