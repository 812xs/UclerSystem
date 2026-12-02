import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import TitleBar from '../components/TitleBar';
import { useToast } from '../components/Toast';
import { loginWithPassword, loginWithDevice } from '../services/authService';
import { useAuthStore } from '../store/authStore';
import '../styles/login.css';

const QR_REFRESH_SECONDS = 300;

function LockIcon() {
    return (
        <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x={3} y={11} width={18} height={11} rx={2} ry={2} />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
    );
}

function QrIcon() {
    return (
        <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x={3} y={3} width={7} height={7} />
            <rect x={14} y={3} width={7} height={7} />
            <rect x={3} y={14} width={7} height={7} />
            <path d="M14 14h3v3h-3zM17 17h3v3h-3zM14 20h3" />
        </svg>
    );
}

function EyeIcon({ visible }) {
    if (visible) {
        return (
            <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                <line x1={1} y1={1} x2={23} y2={23} />
            </svg>
        );
    }
    return (
        <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx={12} cy={12} r={3} />
        </svg>
    );
}

function QrSection({ onLoginSuccess }) {
    const canvasRef = useRef(null);
    const [deviceToken, setDeviceToken] = useState(null);
    const [secondsLeft, setSecondsLeft] = useState(QR_REFRESH_SECONDS);
    const [qrReady, setQrReady] = useState(false);
    const [qrError, setQrError] = useState('');
    const [polling, setPolling] = useState(false);
    const pollingRef = useRef(null);
    const tokenRef = useRef(null);

    const generateToken = useCallback(async () => {
        setQrReady(false);
        setQrError('');
        if (!window.electronAPI?.device?.getToken) {
            setQrError('Cihaz bilgisi alınamadı.');
            return;
        }
        try {
            const token = await window.electronAPI.device.getToken();
            tokenRef.current = token;
            setDeviceToken(token);
            setSecondsLeft(QR_REFRESH_SECONDS);
        } catch {
            setQrError('QR kodu oluşturulamadı.');
        }
    }, []);

    useEffect(() => {
        generateToken();
    }, [generateToken]);

    useEffect(() => {
        if (!deviceToken || !canvasRef.current) return;

        import('qrcode').then((QRCode) => {
            QRCode.toCanvas(canvasRef.current, deviceToken, {
                width: 196,
                margin: 1,
                color: { dark: '#000000', light: '#ffffff' },
            }, (err) => {
                if (err) { setQrError('QR kodu çizilemedi.'); return; }
                setQrReady(true);
            });
        });
    }, [deviceToken]);

    useEffect(() => {
        if (!qrReady) return;
        const interval = setInterval(() => {
            setSecondsLeft((s) => {
                if (s <= 1) {
                    generateToken();
                    return QR_REFRESH_SECONDS;
                }
                return s - 1;
            });
        }, 1000);
        return () => clearInterval(interval);
    }, [qrReady, generateToken]);

    useEffect(() => {
        if (!qrReady) return;

        const poll = async () => {
            if (!tokenRef.current) return;
            setPolling(true);
            const { data, error } = await import('../services/authService').then(m =>
                m.loginWithDevice(tokenRef.current)
            );
            setPolling(false);
            if (!error && data) {
                onLoginSuccess(data);
            }
        };

        pollingRef.current = setInterval(poll, 3000);
        return () => clearInterval(pollingRef.current);
    }, [qrReady, onLoginSuccess]);

    const pct = (secondsLeft / QR_REFRESH_SECONDS) * 100;

    return (
        <div className="login-section">
            <div className="qr-section-heading">
                <div className="login-logo">
                    <div className="login-logo-icon">
                        <QrIcon />
                    </div>
                </div>
                <p className="qr-section-title">QR Kod ile Giriş</p>
                <p className="qr-section-subtitle">
                    Mobil uygulamadan "Yetkilendirme Yap" ile bu kodu okutun
                </p>
            </div>

            <div className="qr-canvas-wrap">
                {!qrReady && !qrError && (
                    <div className="qr-loading-box" aria-label="QR kodu yükleniyor">
                        <div className="qr-spinner" aria-hidden="true" />
                    </div>
                )}
                <div className="qr-canvas-box" style={{ display: qrReady ? 'flex' : 'none' }}>
                    <canvas ref={canvasRef} aria-label="Giriş QR kodu" />
                </div>
                {qrError && <p className="qr-status-error" role="alert">{qrError}</p>}

                {qrReady && (
                    <>
                        <div className="qr-timer-bar" aria-hidden="true">
                            <div className="qr-timer-fill" style={{ width: `${pct}%` }} />
                        </div>
                        <p className="qr-timer">{secondsLeft} saniye sonra yenilenir</p>
                    </>
                )}
            </div>
        </div>
    );
}

export default function LoginPage() {
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [fieldError, setFieldError] = useState('');
    const toast = useToast();
    const signIn = useAuthStore((s) => s.signIn);
    const navigate = useNavigate();

    const handleSuccess = useCallback((data) => {
        signIn(data.user, data.token);
        navigate('/', { replace: true });
    }, [signIn, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFieldError('');

        if (!password.trim()) {
            setFieldError('Şifre boş olamaz.');
            return;
        }

        setLoading(true);
        const { data, error } = await loginWithPassword(password);
        setLoading(false);

        if (error) {
            if (error.includes('yetki')) {
                setFieldError(error);
            } else {
                toast(error, 'error');
            }
            return;
        }

        handleSuccess(data);
    };

    return (
        <div className="login-root">
            <TitleBar />
            <main className="login-body">
                <div className="login-card">
                    <div className="login-section">
                        <div className="login-logo">
                            <div className="login-logo-icon">
                                <LockIcon />
                            </div>
                        </div>
                        <div className="login-heading">
                            <h1 className="login-title">Yönetim Paneli</h1>
                            <p className="login-subtitle">Devam etmek için şifrenizi girin</p>
                        </div>
                        <form className="login-form" onSubmit={handleSubmit} noValidate>
                            <div className="form-group">
                                <label className="form-label" htmlFor="password">Şifre</label>
                                <div style={{ position: 'relative' }}>
                                    <input
                                        id="password"
                                        type={showPassword ? 'text' : 'password'}
                                        className={`form-input${fieldError ? ' input-error' : ''}`}
                                        value={password}
                                        onChange={(e) => {
                                            setPassword(e.target.value);
                                            if (fieldError) setFieldError('');
                                        }}
                                        placeholder="Şifrenizi girin"
                                        autoComplete="current-password"
                                        autoFocus
                                        style={{ paddingRight: '44px' }}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((v) => !v)}
                                        aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                                        style={{
                                            position: 'absolute',
                                            right: '12px',
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            color: 'var(--color-text-secondary)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            background: 'none',
                                            border: 'none',
                                            cursor: 'pointer',
                                            padding: '4px',
                                        }}
                                    >
                                        <EyeIcon visible={showPassword} />
                                    </button>
                                </div>
                                {fieldError && <p className="form-error" role="alert">{fieldError}</p>}
                            </div>
                            <button type="submit" className="btn-primary" disabled={loading}>
                                {loading ? <span className="login-spinner" aria-hidden="true" /> : null}
                                {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
                            </button>
                        </form>
                    </div>

                    <div className="login-divider" aria-hidden="true" />

                    <QrSection onLoginSuccess={handleSuccess} />
                </div>
            </main>
        </div>
    );
}
