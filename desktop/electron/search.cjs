'use strict';
// Resim numarasıyla dosya arama. "123, 456" = iki ayrı numara; "MC_PUR 0093" = ikisi de yolda geçmeli.
const low = (s) => String(s).toLocaleLowerCase('tr').replace(/ı/g, 'i');
const squash = (s) => low(s).replace(/[\s_\-.]+/g, '');

const splitTerms = (q) => String(q || '').split(/[,;\n]+/).map((t) => t.trim()).filter((t) => squash(t).length >= 3);

function scoreToken(token, stem, parent, whole) {
  if (stem === token) return 100;
  if (stem.startsWith(token)) return 80;
  if (stem.includes(token)) return 60;
  if (parent.includes(token)) return 40;
  return whole.includes(token) ? 10 : 0;
}

// Yolun sadeleştirilmiş hali bir kez hesaplanır (200 bin dosyada aramayı hızlandırır).
const cache = new Map();
function wholeOf(rel) {
  let v = cache.get(rel);
  if (v === undefined) { v = squash(rel); cache.set(rel, v); }
  return v;
}

function searchFiles(files, query, limit = 150) {
  const terms = splitTerms(query).map((t) => ({ term: t, tokens: t.split(/\s+/).map(squash).filter(Boolean) }));
  const hits = terms.map(() => []);
  if (terms.length) {
    for (const rel of files) {
      const whole = wholeOf(rel);
      // Hızlı eleme: hiçbir numaranın tüm parçaları yolda yoksa ayrıntıya girme.
      if (!terms.some((t) => t.tokens.every((tok) => whole.includes(tok)))) continue;
      const parts = rel.split('\\');
      const name = parts[parts.length - 1];
      const stem = squash(name.replace(/\.[^.]+$/, ''));
      const parent = squash(parts[parts.length - 2] || '');
      terms.forEach((t, i) => {
        let total = 0;
        let best = 0;
        for (const tok of t.tokens) {
          const s = scoreToken(tok, stem, parent, whole);
          if (!s) return;
          total += s;
          best = Math.max(best, s);
        }
        // En az bir parça dosya adında ya da bulunduğu klasörde geçmeli.
        if (best >= 40) hits[i].push({ rel, name, folder: parts.slice(0, -1).join('\\'), score: total });
      });
    }
  }
  return {
    groups: terms.map((t, i) => ({
      term: t.term,
      total: hits[i].length,
      items: hits[i].sort((a, b) => b.score - a.score || a.rel.localeCompare(b.rel, 'tr')).slice(0, limit),
    })),
  };
}

module.exports = { searchFiles, splitTerms };
