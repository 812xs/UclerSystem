import React, { useEffect, useState, useCallback } from 'react';
import { getStatistics } from '../services/adminService';
import { useToast } from '../components/Toast';
import '../styles/statistics.css';

function formatDuration(seconds) {
    if (!seconds || seconds <= 0) return '0d';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0 && m > 0) return `${h}s ${m}d`;
    if (h > 0) return `${h}s`;
    return `${m}d`;
}

function StatCard({ title, children }) {
    return (
        <section className="stat-card" aria-label={title}>
            <h2 className="stat-card-title">{title}</h2>
            <div className="stat-card-body">{children}</div>
        </section>
    );
}

function RankingList({ items, primaryKey, valueKey, valueFormatter, secondaryKey, emptyText }) {
    if (!items || items.length === 0) {
        return <p className="stat-empty">{emptyText}</p>;
    }
    const maxValue = items[0]?.[valueKey] ?? 0;
    return (
        <ol className="stat-ranking" aria-label="Sıralama listesi">
            {items.map((item, idx) => {
                const value = item[valueKey] ?? 0;
                const pct = maxValue > 0 ? (value / maxValue) * 100 : 0;
                return (
                    <li key={item.id ?? idx} className="stat-ranking-item">
                        <span className="stat-rank-number" aria-hidden="true">{idx + 1}</span>
                        <div className="stat-rank-info">
                            <span className="stat-rank-name">{item[primaryKey]}</span>
                            {secondaryKey && item[secondaryKey] && (
                                <span className="stat-rank-secondary">{item[secondaryKey]}</span>
                            )}
                        </div>
                        <span className="stat-rank-value">{valueFormatter(value)}</span>
                        <div className="stat-rank-track" aria-hidden="true">
                            <div className="stat-rank-fill" style={{ width: `${pct}%` }} />
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}

export default function StatisticsPage() {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const toast = useToast();

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        const { data, error: err } = await getStatistics();
        if (err) {
            setError(err);
            toast(err, 'error');
        } else if (!data) {
            setError('Sunucudan boş yanıt alındı.');
        } else {
            setStats(data);
        }
        setLoading(false);
    }, [toast]);

    useEffect(() => { load(); }, [load]);

    if (loading) {
        return (
            <div className="stat-loading" role="status" aria-live="polite">
                <div className="stat-spinner" aria-hidden="true" />
                <span>İstatistikler yükleniyor...</span>
            </div>
        );
    }

    if (error) {
        return (
            <div className="stat-error" role="alert">
                <p>İstatistikler yüklenemedi: {error}</p>
            </div>
        );
    }

    const machines = stats?.machines ?? [];
    const workers = stats?.workers ?? [];
    const longestOps = stats?.longest_ops ?? [];
    const overtimeForms = stats?.overtime_forms ?? [];
    const leaveForms = stats?.leave_forms ?? [];
    const statusForms = stats?.status_forms ?? [];

    return (
        <main className="stat-page">
            <header className="stat-header">
                <h1 className="stat-page-title">İstatistikler</h1>
                <button className="btn btn-secondary stat-refresh-btn" onClick={load} aria-label="Yenile">
                    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="23 4 23 10 17 10" />
                        <polyline points="1 20 1 14 7 14" />
                        <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                    </svg>
                    Yenile
                </button>
            </header>

            <div className="stat-grid stat-grid-top">
                <StatCard title="Makina Kullanımı">
                    <RankingList
                        items={machines}
                        primaryKey="name"
                        valueKey="total_operations"
                        valueFormatter={(v) => `${v} işlem`}
                        emptyText="Henüz veri yok."
                    />
                </StatCard>

                <StatCard title="Çalışan Performansı">
                    <RankingList
                        items={workers}
                        primaryKey="full_name"
                        valueKey="total_operations"
                        valueFormatter={(v) => `${v} işlem`}
                        emptyText="Henüz veri yok."
                    />
                </StatCard>

                <StatCard title="En Uzun Süren İşler">
                    <RankingList
                        items={longestOps}
                        primaryKey="part_name"
                        secondaryKey="drawing_number"
                        valueKey="duration_seconds"
                        valueFormatter={formatDuration}
                        emptyText="Henüz veri yok."
                    />
                </StatCard>
            </div>

            <div className="stat-grid stat-grid-bottom">
                <StatCard title="Mesai İstatistikleri">
                    <RankingList
                        items={overtimeForms}
                        primaryKey="full_name"
                        valueKey="form_count"
                        valueFormatter={(v) => `${v} form`}
                        emptyText="Henüz veri yok."
                    />
                </StatCard>

                <StatCard title="İzin İstatistikleri">
                    <RankingList
                        items={leaveForms}
                        primaryKey="full_name"
                        valueKey="form_count"
                        valueFormatter={(v) => `${v} form`}
                        emptyText="Henüz veri yok."
                    />
                </StatCard>

                <StatCard title="Durum İstatistikleri">
                    <RankingList
                        items={statusForms}
                        primaryKey="full_name"
                        valueKey="form_count"
                        valueFormatter={(v) => `${v} form`}
                        emptyText="Henüz veri yok."
                    />
                </StatCard>
            </div>
        </main>
    );
}
