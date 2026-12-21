import React, { useEffect, useState } from 'react';

const api = typeof window !== 'undefined' ? window.electronAPI : undefined;

export default function TitleBar() {
  const [max, setMax] = useState(false);
  useEffect(() => {
    if (!api?.window) return undefined;
    api.window.isMaximized().then(setMax).catch(() => {});
    return api.window.onMaximizeChange(setMax);
  }, []);

  return (
    <header className="titlebar">
      <div className="titlebar-brand">
        <span className="brand-dot" />
        <span>Üçler Makina</span>
        <span className="titlebar-sub">Yönetim Paneli</span>
      </div>
      {api?.window && (
        <div className="titlebar-controls">
          <button aria-label="Küçült" onClick={() => api.window.minimize()}>
            <svg width="12" height="12" viewBox="0 0 12 12"><path d="M1 6h10" stroke="currentColor" strokeWidth="1.2" /></svg>
          </button>
          <button aria-label={max ? 'Önceki boyut' : 'Büyüt'} onClick={() => api.window.maximize()}>
            {max ? (
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.2"><rect x="2.5" y="0.5" width="8" height="8" /><path d="M0.5 3.5v8h8" /></svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.2"><rect x="1.5" y="1.5" width="9" height="9" /></svg>
            )}
          </button>
          <button className="close" aria-label="Kapat" onClick={() => api.window.close()}>
            <svg width="12" height="12" viewBox="0 0 12 12"><path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.2" /></svg>
          </button>
        </div>
      )}
    </header>
  );
}
