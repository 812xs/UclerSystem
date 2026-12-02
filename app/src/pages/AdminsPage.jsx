import React, { useEffect, useState, useCallback } from 'react';
import { getAdmins, createAdmin } from '../services/adminService';
import { useToast } from '../components/Toast';
import { rpcAuth } from '../lib/api';
import '../styles/management.css';

function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
}

function CreateModal({ onClose, onCreated }) {
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [nameError, setNameError] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [loading, setLoading] = useState(false);
    const toast = useToast();

    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        let valid = true;
        if (!name.trim()) { setNameError('Ad soyad boş olamaz.'); valid = false; }
        if (!password.trim()) { setPasswordError('Şifre boş olamaz.'); valid = false; }
        if (!valid) return;

        setLoading(true);
        const { error } = await createAdmin(name.trim(), password.trim());
        setLoading(false);

        if (error) { toast(error, 'error'); return; }
        toast('Yönetici oluşturuldu.', 'success');
        onCreated();
        onClose();
    };

    return (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="create-admin-title" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="modal">
                <div className="modal-header">
                    <h2 className="modal-title" id="create-admin-title">Yönetici Ekle</h2>
                    <button className="modal-close-btn" onClick={onClose} aria-label="Kapat">
                        <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1={18} y1={6} x2={6} y2={18} /><line x1={6} y1={6} x2={18} y2={18} /></svg>
                    </button>
                </div>
                <form onSubmit={handleSubmit} noValidate>
                    <div className="modal-body">
                        <div className="form-field">
                            <label htmlFor="admin-name">Ad Soyad <span className="required" aria-hidden="true">*</span></label>
                            <input id="admin-name" type="text" value={name} onChange={(e) => { setName(e.target.value); setNameError(''); }} className={nameError ? 'error' : ''} autoFocus autoComplete="off" />
                            {nameError && <span className="field-error" role="alert">{nameError}</span>}
                        </div>
                        <div className="form-field">
                            <label htmlFor="admin-password">Şifre <span className="required" aria-hidden="true">*</span></label>
                            <input id="admin-password" type="text" value={password} onChange={(e) => { setPassword(e.target.value); setPasswordError(''); }} className={passwordError ? 'error' : ''} autoComplete="off" />
                            {passwordError && <span className="field-error" role="alert">{passwordError}</span>}
                        </div>
                    </div>
                    <div className="modal-footer">
                        <button type="button" className="btn btn-secondary" onClick={onClose}>İptal</button>
                        <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Kaydediliyor...' : 'Kaydet'}</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function DeleteModal({ admin, onClose, onDeleted }) {
    const [loading, setLoading] = useState(false);
    const toast = useToast();

    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    const handleDelete = async () => {
        setLoading(true);
        const { error } = await rpcAuth('admin_delete_admin', { p_admin_id: admin.id });
        setLoading(false);

        if (error) { toast(error, 'error'); return; }
        toast('Yönetici silindi.', 'success');
        onDeleted();
        onClose();
    };

    return (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="delete-admin-title" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="modal">
                <div className="modal-header">
                    <h2 className="modal-title" id="delete-admin-title">Yönetici Sil</h2>
                    <button className="modal-close-btn" onClick={onClose} aria-label="Kapat">
                        <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1={18} y1={6} x2={6} y2={18} /><line x1={6} y1={6} x2={18} y2={18} /></svg>
                    </button>
                </div>
                <div className="modal-body">
                    <p className="confirm-modal-text">
                        <strong>{admin.full_name}</strong> adlı yöneticiyi silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
                    </p>
                </div>
                <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={onClose}>İptal</button>
                    <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={loading}>{loading ? 'Siliniyor...' : 'Sil'}</button>
                </div>
            </div>
        </div>
    );
}

export default function AdminsPage() {
    const [admins, setAdmins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [createOpen, setCreateOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const toast = useToast();

    const load = useCallback(async () => {
        setLoading(true);
        const { data, error } = await getAdmins();
        if (error) { toast(error, 'error'); }
        else { setAdmins(Array.isArray(data) ? data : []); }
        setLoading(false);
    }, [toast]);

    useEffect(() => { load(); }, [load]);

    return (
        <main className="mgmt-page">
            <header className="mgmt-header">
                <h1 className="mgmt-title">Yöneticiler</h1>
                <div className="mgmt-header-actions">
                    <button className="btn btn-primary" onClick={() => setCreateOpen(true)}>
                        <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1={12} y1={5} x2={12} y2={19} /><line x1={5} y1={12} x2={19} y2={12} /></svg>
                        Yönetici Ekle
                    </button>
                </div>
            </header>

            <div className="mgmt-table-wrap">
                {loading ? (
                    <div className="mgmt-loading" role="status" aria-live="polite">
                        <div className="mgmt-spinner" aria-hidden="true" />
                        Yükleniyor...
                    </div>
                ) : admins.length === 0 ? (
                    <div className="mgmt-empty">Henüz yönetici eklenmemiş.</div>
                ) : (
                    <table className="mgmt-table" aria-label="Yöneticiler listesi">
                        <thead>
                            <tr>
                                <th>Ad Soyad</th>
                                <th className="col-date">Kayıt Tarihi</th>
                                <th className="col-actions">İşlemler</th>
                            </tr>
                        </thead>
                        <tbody>
                            {admins.map((a) => (
                                <tr key={a.id}>
                                    <td>{a.full_name}</td>
                                    <td className="col-date">{formatDate(a.created_at)}</td>
                                    <td className="col-actions">
                                        <div className="mgmt-actions">
                                            <button className="mgmt-action-btn danger" onClick={() => setDeleteTarget(a)} aria-label={`${a.full_name} sil`} title="Sil">
                                                <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></svg>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {createOpen && <CreateModal onClose={() => setCreateOpen(false)} onCreated={load} />}
            {deleteTarget && <DeleteModal admin={deleteTarget} onClose={() => setDeleteTarget(null)} onDeleted={load} />}
        </main>
    );
}
