import React, { useEffect, useRef } from 'react';
import QRCode from 'qrcode';

export default function QrModal({ title, value, onClose }) {
    const canvasRef = useRef(null);

    useEffect(() => {
        if (!canvasRef.current || !value) return;
        QRCode.toCanvas(canvasRef.current, value, {
            width: 220,
            margin: 2,
            color: { dark: '#000000', light: '#ffffff' },
        });
    }, [value]);

    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    const handleDownload = () => {
        if (!canvasRef.current) return;
        const link = document.createElement('a');
        link.download = `${title.replace(/\s+/g, '_')}_QR.png`;
        link.href = canvasRef.current.toDataURL('image/png');
        link.click();
    };

    return (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="qr-modal-title" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="modal" style={{ maxWidth: '320px' }}>
                <div className="modal-header">
                    <h2 className="modal-title" id="qr-modal-title">{title}</h2>
                    <button className="modal-close-btn" onClick={onClose} aria-label="Kapat">
                        <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <line x1={18} y1={6} x2={6} y2={18} />
                            <line x1={6} y1={6} x2={18} y2={18} />
                        </svg>
                    </button>
                </div>
                <div className="qr-modal-body">
                    <div className="qr-canvas-wrap">
                        <canvas ref={canvasRef} aria-label={`${title} QR kodu`} />
                    </div>
                    <p className="qr-value">{value}</p>
                </div>
                <div className="modal-footer">
                    <button className="btn btn-secondary" onClick={onClose}>Kapat</button>
                    <button className="btn btn-primary" onClick={handleDownload}>
                        <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1={12} y1={15} x2={12} y2={3} />
                        </svg>
                        İndir
                    </button>
                </div>
            </div>
        </div>
    );
}
