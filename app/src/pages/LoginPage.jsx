import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import TitleBar from '../components/TitleBar';
import { useToast } from '../components/Toast';
import { loginWithPassword } from '../services/authService';
import { useAuthStore } from '../store/authStore';
import '../styles/login.css';

function LockIcon() {
    return (
        <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x={3} y={11} width={18} height={11} rx={2} ry={2} />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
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

export default function LoginPage() {
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [fieldError, setFieldError] = useState('');
    const toast = useToast();
    const signIn = useAuthStore((s) => s.signIn);
    const navigate = useNavigate();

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

        signIn(data.user, data.token);
        navigate('/', { replace: true });
    };

    return (
        <div className="login-root">
            <TitleBar />
            <main className="login-body">
                <div className="login-card">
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
            </main>
        </div>
    );
}