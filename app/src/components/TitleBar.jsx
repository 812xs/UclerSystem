import React, { useEffect, useState } from 'react';
import '../styles/titlebar.css';

function MinimizeIcon() {
    return (
        <svg width={12} height={12} viewBox="0 0 12 12" fill="none">
            <rect x={1} y={5.5} width={10} height={1.5} rx={0.75} fill="currentColor" />
        </svg>
    );
}

function MaximizeIcon({ isMaximized }) {
    if (isMaximized) {
        return (
            <svg width={12} height={12} viewBox="0 0 12 12" fill="none">
                <rect x={3} y={1} width={8} height={8} rx={1} stroke="currentColor" strokeWidth={1.5} />
                <path d="M1 4v6a1 1 0 0 0 1 1h6" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
            </svg>
        );
    }
    return (
        <svg width={12} height={12} viewBox="0 0 12 12" fill="none">
            <rect x={1} y={1} width={10} height={10} rx={1.5} stroke="currentColor" strokeWidth={1.5} />
        </svg>
    );
}

function CloseIcon() {
    return (
        <svg width={12} height={12} viewBox="0 0 12 12" fill="none">
            <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
        </svg>
    );
}

function AppIcon() {
    return (
        <svg width={18} height={18} viewBox="0 0 24 24" fill="none">
            <rect x={2} y={3} width={20} height={18} rx={3} stroke="var(--color-primary)" strokeWidth={2} />
            <path d="M8 9h8M8 13h5" stroke="var(--color-primary)" strokeWidth={2} strokeLinecap="round" />
        </svg>
    );
}

export default function TitleBar() {
    const [isMaximized, setIsMaximized] = useState(false);

    useEffect(() => {
        window.electronAPI?.isMaximized().then(setIsMaximized);
        const cleanup = window.electronAPI?.onMaximizedChange(setIsMaximized);
        return cleanup;
    }, []);

    return (
        <header className="titlebar" role="banner">
            <div className="titlebar-brand">
                <AppIcon />
                <span className="titlebar-brand-name">Üçler Makina</span>
            </div>
            <div className="titlebar-controls" role="toolbar" aria-label="Pencere kontrolleri">
                <button
                    className="titlebar-btn"
                    onClick={() => window.electronAPI?.minimize()}
                    aria-label="Küçült"
                    title="Küçült"
                >
                    <MinimizeIcon />
                </button>
                <button
                    className="titlebar-btn"
                    onClick={() => window.electronAPI?.maximize()}
                    aria-label={isMaximized ? 'Küçük pencere' : 'Büyüt'}
                    title={isMaximized ? 'Küçük pencere' : 'Büyüt'}
                >
                    <MaximizeIcon isMaximized={isMaximized} />
                </button>
                <button
                    className="titlebar-btn titlebar-btn-close"
                    onClick={() => window.electronAPI?.close()}
                    aria-label="Kapat"
                    title="Kapat"
                >
                    <CloseIcon />
                </button>
            </div>
        </header>
    );
}