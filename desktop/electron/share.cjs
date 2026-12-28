'use strict';
// Ortak alandaki teknik resimlerin dizini ve güvenli okuma (yalnızca kök klasörün altı, salt okunur).
//
// Okuma mantığı: uygulama açılır açılmaz başlar. Ortak alan BİR KEZ taranır ve dizin diske kaydedilir;
// sonraki açılışlarda anında kullanılır. Uygulama açıkken eklenen/silinen dosyalar klasör izlemeyle
// dizine işlenir. Uygulama kapalıyken olan değişiklikler için haftada bir sessiz tazeleme yapılır.
// Yarıda kapanan tarama, kaldığı yerden devam eder.
const fs = require('fs');
const path = require('path');
const { searchFiles } = require('./search.cjs');

const DEFAULT_ROOT = '\\\\192.168.1.3\\OrtakAlan\\ALMANYA';
const EXT = /\.(pdf|png|jpe?g|webp|gif|bmp|tiff?)$/i;
const MAX_BYTES = 40 * 1024 * 1024;
const REFRESH_MS = 7 * 24 * 60 * 60 * 1000;
const RETRY_MS = 60 * 1000;

const wanted = (rel) => EXT.test(rel) && !path.win32.basename(rel).startsWith('~');

function createShare({ dir, notify, defaultRoot = DEFAULT_ROOT, checkpointMs = 30000, applyMs = 2000 }) {
  const cfgFile = path.join(dir, 'share.json');
  const indexFile = path.join(dir, 'share-index.json');
  const partialFile = path.join(dir, 'share-partial.json');
  const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
  const writeJson = (f, v) => {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(`${f}.tmp`, JSON.stringify(v));
    fs.renameSync(`${f}.tmp`, f); // yarım yazılmış dosya kalmaz
  };

  let root = readJson(cfgFile)?.root || defaultRoot;
  let index = null; // {root, at, files}
  let scanning = null; // {root, files, queue, busy}
  let error = '';
  let started = false;
  let watcher = null;
  let retryTimer = null;
  const changes = new Set();
  let applyTimer = null;
  let dirty = false;

  const status = () => ({
    root, error, scanning: !!scanning,
    count: index ? index.files.length : scanning ? scanning.files.length : 0,
    at: index?.at || null,
  });

  const save = () => {
    if (!dirty || !index) return;
    try { writeJson(indexFile, index); dirty = false; } catch { /* sonraki denemede yazılır */ }
  };

  const checkpoint = (job) => {
    try { writeJson(partialFile, { root: job.root, files: job.files, queue: [...job.queue, ...job.busy] }); } catch { /* önemsiz */ }
  };

  /** Klasör ağacını okur; job.queue bitene kadar sürer. */
  function walk(job, isAlive, onTick) {
    return new Promise((resolve) => {
      const next = () => {
        if (!isAlive()) return resolve();
        if (!job.queue.length && !job.busy.size) return resolve();
        while (job.busy.size < 12 && job.queue.length) {
          const rel = job.queue.pop();
          job.busy.add(rel);
          fs.promises.readdir(path.join(job.root, rel), { withFileTypes: true })
            .then((entries) => {
              for (const e of entries) {
                const child = rel ? `${rel}${path.sep}${e.name}` : e.name;
                if (e.isDirectory()) job.queue.push(child);
                else if (wanted(child)) job.files.push(child);
              }
            })
            .catch(() => {}) // erişilemeyen klasör atlanır
            .finally(() => { job.busy.delete(rel); onTick(); next(); });
        }
        return undefined;
      };
      next();
    });
  }

  async function scan() {
    if (scanning) return;
    const saved = readJson(partialFile);
    const resume = saved && saved.root === root && saved.queue?.length;
    const job = { root, files: resume ? saved.files : [], queue: resume ? saved.queue : [''], busy: new Set() };
    scanning = job;
    error = '';
    notify(status());
    try {
      await fs.promises.access(job.root);
      let told = Date.now();
      let kept = Date.now();
      await walk(job, () => scanning === job, () => {
        const now = Date.now();
        if (now - told > 1500) { told = now; notify(status()); }
        if (now - kept > checkpointMs) { kept = now; checkpoint(job); }
      });
      if (scanning !== job) return;
      index = { root: job.root, at: Date.now(), files: [...new Set(job.files)] };
      dirty = true;
      save();
      fs.rmSync(partialFile, { force: true });
    } catch {
      error = `Ortak alana erişilemiyor: ${job.root}`;
      retryLater();
    } finally {
      if (scanning === job) scanning = null;
      notify(status());
    }
  }

  // ---- Canlı izleme: yalnızca değişen dosyalar işlenir ----
  async function applyChanges() {
    applyTimer = null;
    if (!index) return; // tarama bitince tekrar denenir
    const batch = [...changes];
    changes.clear();
    const files = new Set(index.files);
    const before = files.size;
    let touched = false;
    for (const rel of batch) {
      try {
        const st = await fs.promises.stat(path.join(root, rel));
        if (st.isDirectory()) {
          // Taşınan/yeni klasör: yalnızca o klasör okunur.
          if (![...files].some((f) => f.startsWith(rel + path.sep))) {
            const job = { root, files: [], queue: [rel], busy: new Set() };
            await walk(job, () => true, () => {});
            job.files.forEach((f) => files.add(f));
          }
        } else if (wanted(rel)) files.add(rel);
      } catch (e) {
        if (e.code !== 'ENOENT') continue;
        if (files.delete(rel)) touched = true;
        for (const f of files) if (f.startsWith(rel + path.sep)) { files.delete(f); touched = true; }
      }
    }
    if (touched || files.size !== before) {
      index = { ...index, files: [...files] };
      dirty = true;
      notify(status());
    }
  }

  const queueApply = () => { if (!applyTimer) applyTimer = setTimeout(applyChanges, applyMs); };

  function watch() {
    if (watcher) return;
    try {
      watcher = fs.watch(root, { recursive: true }, (_type, name) => {
        if (!name) return;
        changes.add(String(name));
        queueApply();
      });
      watcher.on('error', () => { stopWatch(); retryLater(); });
    } catch {
      retryLater();
    }
  }
  const stopWatch = () => { if (watcher) { watcher.close(); watcher = null; } };

  /** Ağ koparsa bir süre sonra yeniden bağlanır. */
  function retryLater() {
    if (retryTimer) return;
    retryTimer = setTimeout(() => { retryTimer = null; watch(); if (!index) scan(); }, RETRY_MS);
    retryTimer.unref?.();
  }

  const saver = setInterval(save, 60000);
  saver.unref?.();

  function start() {
    if (started) return;
    started = true;
    const saved = readJson(indexFile);
    if (saved && saved.root === root) index = saved;
    watch();
    if (!index || Date.now() - index.at > REFRESH_MS) scan().then(() => { if (changes.size) queueApply(); });
  }

  return {
    start,
    status: () => { start(); return status(); },
    rescan: () => { start(); scan(); return status(); },
    setRoot(next) {
      root = next;
      writeJson(cfgFile, { root });
      fs.rmSync(partialFile, { force: true });
      stopWatch(); changes.clear();
      index = null; scanning = null; started = true;
      watch();
      scan();
      return status();
    },
    search(query) {
      start();
      const files = index ? index.files : scanning ? scanning.files : [];
      return { ...searchFiles(files, query), status: status() };
    },
    /** Uygulama kapanırken: yarım taramayı ve değişiklikleri sakla. */
    close() {
      if (scanning) checkpoint(scanning);
      save();
      stopWatch();
      clearInterval(saver);
      clearTimeout(applyTimer);
      clearTimeout(retryTimer);
      scanning = null;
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
