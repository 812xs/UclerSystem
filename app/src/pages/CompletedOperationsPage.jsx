import React, { useEffect, useState, useCallback } from 'react';
import { getCompletedOperations } from '../services/adminService';
import { useToast } from '../components/Toast';
import '../styles/management.css';

function formatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function CompletedOperationsPage() {
    const [operations, setOperations] = useState([]);
    const [loading, setLoading] = useState(true);
    const toast = useToast();

    const load = useCallback(async () => {
        setLoading(true);
        const { data, error } = await getCompletedOperations();
        if (error) { toast(error, 'error'); }
        else { setOperations(Array.isArray(data) ? data : []); }
        setLoading(false);
    }, [toast]);

    useEffect(() => { load(); }, [load]);

    return (
        <main className="mgmt-page">
            <header className="mgmt-header">
                <h1 className="mgmt-title">Geçmiş Üretimler</h1>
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
                ) : operations.length === 0 ? (
                    <div className="mgmt-empty">Henüz tamamlanan üretim bulunmuyor.</div>
                ) : (
                    <table className="mgmt-table" aria-label="Geçmiş üretimler listesi">
                        <thead>
                            <tr>
                                <th>Parça Adı</th>
                                <th>Resim No</th>
                                <th>Çalışan</th>
                                <th>Makina</th>
                                <th className="col-date">Tamamlanma</th>
                            </tr>
                        </thead>
                        <tbody>
                            {operations.map((op) => (
                                <tr key={op.id}>
                                    <td>{op.part_name}</td>
                                    <td>{op.drawing_number}</td>
                                    <td>{op.worker_name}</td>
                                    <td>{op.machine_name}</td>
                                    <td className="col-date">{formatDateTime(op.updated_at)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </main>
    );
}
