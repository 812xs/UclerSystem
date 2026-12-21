import React, { useEffect, useState } from 'react';

// Yeni sürüm bildirimi (yalnız paketlenmiş Electron uygulamasında çalışır).
export default function UpdateBanner() {
  const [st, setSt] = useState(null);
  useEffect(() => {
    const api = window.electronAPI && window.electronAPI.updater;
    if (!api) return undefined;
    return api.onStatus((s) => setSt(s));
  }, []);
  if (!st || st.state === 'none') return null;
  const api = window.electronAPI.updater;
  return (
    <div className="update-banner no-print" role="status">
      {st.state === 'available' && (<>
        <span>Yeni sürüm <b>v{st.version}</b> hazır.</span>
        <button className="btn primary sm" onClick={() => api.download()}>İndir</button>
        <button className="btn sm" onClick={() => setSt(null)}>Sonra</button>
      </>)}
      {st.state === 'downloading' && <span>Güncelleme indiriliyor… %{st.percent}</span>}
      {st.state === 'ready' && (<>
        <span>v{st.version} indirildi.</span>
        <button className="btn primary sm" onClick={() => api.install()}>Yeniden başlat ve kur</button>
      </>)}
      {st.state === 'error' && (<>
        <span>Güncelleme denetlenemedi.</span>
        <button className="btn sm" onClick={() => setSt(null)}>Kapat</button>
      </>)}
    </div>
  );
}
