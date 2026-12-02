import React, { useEffect, useState, useCallback } from 'react';
import { getForms } from '../services/adminService';
import { useToast } from '../components/Toast';
import '../styles/management.css';

function formatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const FORM_CONFIG = {
    overtime: {
        title: 'Mesai Bildirimleri',
        emptyText: 'Henüz mesai bildirimi gönderilmemiş.',
        columns: [
            { key: 'full_name', label: 'Çalışan' },
            { key: 'department', label: 'Departman' },
            { key: 'work_date', label: 'Tarih' },
            { key: 'start_time', label: 'Başlangıç' },
            { key: 'end_time', label: 'Bitiş' },
            { key: 'submitted_at', label: 'Gönderilme', isDate: true },
        ],
    },
    leave: {
        title: 'İzin Bildirimleri',
        emptyText: 'Henüz izin bildirimi gönderilmemiş.',
        columns: [
            { key: 'full_name', label: 'Çalışan' },
            { key: 'department', label: 'Departman' },
            { key: 'leave_date', label: 'İzin Tarihi' },
            { key: 'reason', label: 'Sebep' },
            { key: 'submitted_at', label: 'Gönderilme', isDate: true },
        ],
    },
    status: {
        title: 'Durum Bildirimleri',
        emptyText: 'Henüz durum bildirimi gönderilmemiş.',
        columns: [
            { key: 'full_name', label: 'Çalışan' },
            { key: 'department', label: 'Departman' },
            { key: 'reason', label: 'Sebep' },
            { key: 'description', label: 'Açıklama' },
            { key: 'submitted_at', label: 'Gönderilme', isDate: true },
        ],
    },
};

export default function FormsPage({ type }) {
    const config = FORM_CONFIG[type];
    const [forms, setForms] = useState([]);
    const [loading, setLoading] = useState(true);
    const toast = useToast();

    const load = useCallback(async () => {
        setLoading(true);
        const { data, error } = await getForms(type);
        if (error) { toast(error, 'error'); }
        else { setForms(Array.isArray(data) ? data : []); }
        setLoading(false);
    }, [type, toast]);

    useEffect(() => { load(); }, [load]);

    return (
        <main className="mgmt-page">
            <header className="mgmt-header">
                <h1 className="mgmt-title">{config.title}</h1>
                <div className="mgmt-header-actions">
                    <button className="btn btn-secondary" onClick={load} aria-label="Yenile">
                        <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <polyline points="23 4 23 10 17 10" />
                            <polyline points="1 20 1 14 7 14" />
                            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                        </svg>
                        Yenile
                    </button>
                </div>
            </header>

            <div className="mgmt-table-wrap">
                {loading ? (
                    <div className="mgmt-loading" role="status" aria-live="polite">
                        <div className="mgmt-spinner" aria-hidden="true" />
                        Yükleniyor...
                    </div>
                ) : forms.length === 0 ? (
                    <div className="mgmt-empty">{config.emptyText}</div>
                ) : (
                    <table className="mgmt-table" aria-label={`${config.title} listesi`}>
                        <thead>
                            <tr>
                                {config.columns.map((col) => (
                                    <th key={col.key} className={col.isDate ? 'col-date' : undefined}>
                                        {col.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {forms.map((form) => (
                                <tr key={form.id}>
                                    {config.columns.map((col) => (
                                        <td key={col.key} className={col.isDate ? 'col-date' : undefined}>
                                            {col.isDate
                                                ? formatDateTime(form[col.key])
                                                : (form[col.key] ?? '—')}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </main>
    );
}
