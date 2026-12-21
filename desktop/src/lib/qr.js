import QRCode from 'qrcode';

export const qrDataUrl = (text, width = 320) =>
  QRCode.toDataURL(text, { width, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#172B4D', light: '#FFFFFF' } });

/** QR + başlık/alt başlık içeren PNG (base64 veri URL'si) üretir. */
export async function labeledQrPng(text, title, subtitle) {
  const qr = await qrDataUrl(text, 520);
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = qr; });
  const W = 640, H = 760;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#1677FF'; g.fillRect(0, 0, W, 14);
  g.drawImage(img, 60, 50, 520, 520);
  g.textAlign = 'center';
  g.fillStyle = '#172B4D'; g.font = '700 38px Segoe UI, sans-serif';
  g.fillText(String(title).slice(0, 34), W / 2, 640);
  g.fillStyle = '#718096'; g.font = '400 26px Segoe UI, sans-serif';
  g.fillText(String(subtitle || '').slice(0, 44), W / 2, 685);
  g.fillStyle = '#1677FF'; g.font = '600 20px Segoe UI, sans-serif';
  g.fillText('ÜÇLER QR', W / 2, 735);
  return c.toDataURL('image/png');
}

export function randomHex(bytes = 32) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}
export const safePart = (s) => String(s || 'PC').replace(/[^A-Za-z0-9_.-]/g, '-').slice(0, 40) || 'PC';
export const deviceQrText = (platform, host, code) => `UCLERQR:D:${safePart(platform)}:${safePart(host)}:${code}`;
