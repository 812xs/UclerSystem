// Teknik resim dosyalarını (PDF / TIFF / resim) tarayıcıda sayfa sayfa tuvale çevirir.
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import * as pdfWorker from 'pdfjs-dist/legacy/build/pdf.worker.mjs';
import * as UTIF from 'utif2';

globalThis.pdfjsWorker = pdfWorker; // ayrı worker dosyası gerekmez (file:// ve CSP uyumlu)

const MAX_PAGES = 30;
export const extOf = (name) => (String(name).split('.').pop() || '').toLowerCase();

function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  return [c, g];
}

function scaled(source, w, h, maxSide) {
  const k = Math.min(1, maxSide / Math.max(w, h));
  const [c, g] = canvasOf(w * k, h * k);
  g.imageSmoothingQuality = 'high';
  g.drawImage(source, 0, 0, c.width, c.height);
  return c;
}

/** Dosyayı tuval listesine çevirir. */
export async function renderPages(name, bytes, maxSide = 2400, maxPages = MAX_PAGES) {
  const ext = extOf(name);
  const data = new Uint8Array(bytes).slice(); // pdf.js tamponu devralabilir; kopya ver
  if (ext === 'pdf') {
    const doc = await pdfjs.getDocument({ data, isEvalSupported: false }).promise;
    const out = [];
    try {
      for (let i = 1; i <= Math.min(doc.numPages, maxPages); i += 1) {
        const page = await doc.getPage(i);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: maxSide / Math.max(base.width, base.height) });
        const [c, g] = canvasOf(viewport.width, viewport.height);
        await page.render({ canvasContext: g, viewport }).promise;
        out.push(c);
      }
    } finally {
      doc.destroy();
    }
    return out;
  }
  if (ext === 'tif' || ext === 'tiff') {
    const ifds = UTIF.decode(data.buffer).filter((d) => d.t256);
    return ifds.slice(0, maxPages).map((ifd) => {
      UTIF.decodeImage(data.buffer, ifd);
      const rgba = UTIF.toRGBA8(ifd);
      const raw = document.createElement('canvas');
      raw.width = ifd.width; raw.height = ifd.height;
      raw.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer), ifd.width, ifd.height), 0, 0);
      return scaled(raw, ifd.width, ifd.height, maxSide);
    });
  }
  const bmp = await createImageBitmap(new Blob([data]));
  const out = scaled(bmp, bmp.width, bmp.height, maxSide);
  bmp.close();
  return [out];
}

const b64 = (canvas, quality) => canvas.toDataURL('image/jpeg', quality).split(',')[1];

/** Yüklenecek sayfa verisi: JPEG + küçük görsel. */
export function toUpload(canvas) {
  let c = canvas;
  let data = b64(c, 0.82);
  while (data.length > 3_500_000) {
    c = scaled(c, c.width, c.height, Math.max(c.width, c.height) * 0.8);
    data = b64(c, 0.78);
  }
  return { data, thumb: b64(scaled(canvas, canvas.width, canvas.height, 240), 0.7), width: c.width, height: c.height };
}

const thumbs = new Map();
let chain = Promise.resolve();
/** Listedeki küçük görsel (sırayla üretilir, önbelleğe alınır). */
export function shareThumb(rel, alive) {
  if (thumbs.has(rel)) return Promise.resolve(thumbs.get(rel));
  const job = chain.then(async () => {
    if (!alive()) return null;
    const bytes = await window.electronAPI.share.read(rel);
    const [first] = await renderPages(rel, bytes, 160, 1);
    const url = first ? first.toDataURL('image/jpeg', 0.7) : null;
    thumbs.set(rel, url);
    return url;
  }).catch(() => null);
  chain = job;
  return job;
}
