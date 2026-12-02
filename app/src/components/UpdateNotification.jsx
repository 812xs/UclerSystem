import React, { useEffect, useState } from 'react';
import '../styles/updater.css';

const STATE = {
    IDLE: 'idle',
    AVAILABLE: 'available',
    DOWNLOADING: 'downloading',
    DOWNLOADED: 'downloaded',
    ERROR: 'error',
};

function UpdateIcon() {
    return (
        <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="23 4 23 10 17 10" />
            <polyline points="1 20 1 14 7 14" />
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
        </svg>
    );
}

function CloseIcon() {
    return (
        <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 6L6 18M6 6l12 12" />
        </svg>
    );
}

export default function UpdateNotification() {
    const [state, setState] = useState(STATE.IDLE);
    const [version, setVersion] = useState('');
    const [progress, setProgress] = useState(0);
    const [dismissed, setDismissed] = useState(false);

    useEffect(() => {
        if (!window.electronAPI?.updater) return;

        const cleanups = [
            window.electronAPI.updater.onAvailable((info) => {
                setVersion(info.version);
                setState(STATE.AVAILABLE);
                setDismissed(false);
            }),
            window.electronAPI.updater.onProgress((p) => {
                setProgress(p.percent);
                setState(STATE.DOWNLOADING);
            }),
            window.electronAPI.updater.onDownloaded(() => {
                setState(STATE.DOWNLOADED);
                setProgress(100);
            }),
            window.electronAPI.updater.onError((msg) => {
                    if (msg && msg.includes('dev')) return;
                    setState(STATE.ERROR);
                }),
        ];

        return () => cleanups.forEach((fn) => fn?.());
    }, []);

    if (dismissed || state === STATE.IDLE) return null;

    const handleDownload = () => {
        setState(STATE.DOWNLOADING);
        window.electronAPI.updater.download();
    };

    const handleInstall = () => {
        window.electronAPI.updater.install();
    };

    const handleDismiss = () => setDismissed(true);

    return (
        <div className="update-banner" role="region" aria-label="Güncelleme bildirimi">
            <div className="update-banner-header">
                <div className="update-banner-icon">
                    <UpdateIcon />
                </div>
                <span className="update-banner-title">
                    {state === STATE.DOWNLOADED ? 'Güncelleme Hazır' : 'Yeni Güncelleme'}
                </span>
                {version && (
                    <span className="update-banner-version">v{version}</span>
                )}
                {state !== STATE.DOWNLOADING && (
                    <button className="update-banner-close" onClick={handleDismiss} aria-label="Kapat">
                        <CloseIcon />
                    </button>
                )}
            </div>

            <div className="update-banner-body">
                {state === STATE.AVAILABLE && (
                    <>
                        <p className="update-banner-desc">
                            Yeni bir sürüm mevcut. Şimdi indirip yükleyebilirsiniz.
                        </p>
                        <div className="update-banner-actions">
                            <button className="update-btn-primary" onClick={handleDownload}>
                                <UpdateIcon />
                                İndir
                            </button>
                            <button className="update-btn-secondary" onClick={handleDismiss}>
                                Sonra
                            </button>
                        </div>
                    </>
                )}

                {state === STATE.DOWNLOADING && (
                    <>
                        <div className="update-progress-bar" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                            <div className="update-progress-fill" style={{ width: `${progress}%` }} />
                        </div>
                        <p className="update-progress-label">%{progress} indiriliyor...</p>
                        <div className="update-banner-actions">
                            <button className="update-btn-primary" disabled>
                                <span className="update-spinner" aria-hidden="true" />
                                İndiriliyor
                            </button>
                        </div>
                    </>
                )}

                {state === STATE.DOWNLOADED && (
                    <>
                        <p className="update-banner-desc">
                            Güncelleme indirildi. Uygulamayı yeniden başlatarak yükleyebilirsiniz.
                        </p>
                        <div className="update-banner-actions">
                            <button className="update-btn-primary" onClick={handleInstall}>
                                Yeniden Başlat ve Yükle
                            </button>
                            <button className="update-btn-secondary" onClick={handleDismiss}>
                                Sonra
                            </button>
                        </div>
                    </>
                )}

                {state === STATE.ERROR && (
                    <>
                        <p className="update-banner-desc">
                            Güncelleme sırasında bir hata oluştu. Daha sonra tekrar deneyin.
                        </p>
                        <div className="update-banner-actions">
                            <button className="update-btn-secondary" onClick={handleDismiss}>
                                Kapat
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}