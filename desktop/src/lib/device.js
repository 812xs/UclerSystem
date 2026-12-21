// Cihaz eşleşme kodu + sırrı için güvenli depolama (Electron safeStorage).
const KEY = 'device';
const api = () => (typeof window !== 'undefined' ? window.electronAPI : undefined);

export const hasSecureStore = () => !!api()?.secure;

export async function loadDevice() {
  const a = api();
  if (!a?.secure) return null;
  try {
    const raw = await a.secure.get(KEY);
    const d = raw ? JSON.parse(raw) : null;
    return d?.code && d?.secret ? d : null;
  } catch { return null; }
}
export async function saveDevice(code, secret) {
  const a = api();
  if (!a?.secure) return false;
  return a.secure.set(KEY, JSON.stringify({ code, secret }));
}
export async function forgetDevice() {
  const a = api();
  if (a?.secure) await a.secure.delete(KEY);
}
export async function deviceInfo() {
  const a = api();
  if (a?.device) { try { return await a.device.info(); } catch { /* düş */ } }
  return { platform: 'Web', hostname: 'Tarayici', version: 'dev' };
}

/** Dosya kaydet: Electron diyaloğu, tarayıcıda indirme. */
export async function saveFile({ defaultName, base64, text, mime, filters }) {
  const a = api();
  if (a?.saveFile) return a.saveFile({ defaultName, base64, text, filters });
  const blob = base64
    ? new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], { type: mime })
    : new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
  const u = URL.createObjectURL(blob);
  const l = document.createElement('a');
  l.href = u; l.download = defaultName; l.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
  return { ok: true };
}
