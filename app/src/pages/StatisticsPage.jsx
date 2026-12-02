import React, { useEffect, useState } from 'react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { getStatistics } from '../services/adminService';
import '../styles/statistics.css';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

function formatDuration(seconds) {
    if (!seconds || seconds <= 0) return '0s';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h}s ${m}d`;
    return `${m}d`;
}

function ChartCard({ title, children }) {
    return (
        <div className="stat-card">
            <h2 className="stat-card-title">{title}</h2>
            <div className="stat-card-body">{children}</div>
        </div>
    );
}

function RankingList({ items, valueKey, valueFormatter, emptyText }) {
    if (!items || items.length === 0) {
        return <p className="stat-empty">{emptyText}</p>;
    }
    return (
        <ol className="stat-ranking">
            {items.map((item, idx) => (
                <li key={item.id ?? idx} className="stat-ranking-item">
                    <span className="stat-rank-number">{idx + 1}</span>
                    <span className="stat-rank-name">{item.full_name ?? item.name}</span>
                    <span className="stat-rank-value">{valueFormatter(item[valueKey])}</span>
                    <div
                        className="stat-rank-bar"
                        style={{
                            width: `${items[0][valueKey] > 0 ? (item[valueKey] / items[0][valueKey]) * 100 : 0}%`,
                        }}
                        aria-hidden="true"
                    />
                </li>
            ))}
        </ol>
    );
}

function buildBarData(items, labelKey, valueKey, label, color) {
    return {
        labels: items.map((i) => i[labelKey] ?? i.full_name ?? i.name),
        datasets: [
            {
                label,
                data: items.map((i) => i[valueKey]),
                backgroundColor: color,
                borderRadius: 4,
                borderSkipped: false,
            },
        ],
    };
}

const BAR_OPTIONS = (yFormatter) => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
        legend: { display: false },
        tooltip: {
            callbacks: {
                label: (ctx) => ` ${yFormatter(ctx.raw)}`,
            },
        },
    },
    scales: {
        x: {
            ticks: { color: '#9ca3af', font: { size: 11 } },
            grid: { color: 'rgba(255,255,255,0.05)' },
        },
        y: {
            ticks: {
                color: '#9ca3af',
                font: { size: 11 },
                callback: (v) => yFormatter(v),
            },
            grid: { color: 'rgba(255,255,255,0.05)' },
        },
    },
});

export default function StatisticsPage() {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        getStatistics().then(({ data, error: err }) => {
            if (err) {
                setError(err);
            } else if (!data) {
                setError('Sunucudan boş yanıt alındı.');
            } else {
                setStats(data);
            }
            setLoading(false);
        });
    }, []);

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
    const overtimeForms = stats?.overtime_forms ?? [];
    const leaveForms = stats?.leave_forms ?? [];
    const statusForms = stats?.status_forms ?? [];
    const longestPart = stats?.longest_part ?? null;

    return (
        <main className="stat-page">
            <header className="stat-header">
                <h1 className="stat-page-title">İstatistikler</h1>
            </header>

            <div className="stat-grid">
                <ChartCard title="Makina Kullanımı (İşlem Sayısı)">
                    {machines.length > 0 ? (
                        <div className="stat-chart-wrap">
                            <Bar
                                data={buildBarData(machines, 'name', 'total_operations', 'İşlem', '#3b82f6')}
                                options={BAR_OPTIONS((v) => `${v} işlem`)}
                            />
                        </div>
                    ) : (
                        <p className="stat-empty">Henüz veri yok.</p>
                    )}
                    <RankingList
                        items={machines}
                        valueKey="total_operations"
                        valueFormatter={(v) => `${v} işlem`}
                        emptyText="Henüz veri yok."
                    />
                </ChartCard>

                <ChartCard title="Çalışan Performansı (İşlem Sayısı)">
                    {workers.length > 0 ? (
                        <div className="stat-chart-wrap">
                            <Bar
                                data={buildBarData(workers, 'full_name', 'total_operations', 'İşlem', '#10b981')}
                                options={BAR_OPTIONS((v) => `${v} işlem`)}
                            />
                        </div>
                    ) : (
                        <p className="stat-empty">Henüz veri yok.</p>
                    )}
                    <RankingList
                        items={workers}
                        valueKey="total_operations"
                        valueFormatter={(v) => `${v} işlem`}
                        emptyText="Henüz veri yok."
                    />
                </ChartCard>

                <ChartCard title="Mesai Formu Dolduranlar">
                    {overtimeForms.length > 0 ? (
                        <div className="stat-chart-wrap">
                            <Bar
                                data={buildBarData(overtimeForms, 'full_name', 'form_count', 'Form', '#f59e0b')}
                                options={BAR_OPTIONS((v) => `${v} form`)}
                            />
                        </div>
                    ) : (
                        <p className="stat-empty">Henüz veri yok.</p>
                    )}
                    <RankingList
                        items={overtimeForms}
                        valueKey="form_count"
                        valueFormatter={(v) => `${v} form`}
                        emptyText="Henüz veri yok."
                    />
                </ChartCard>

                <ChartCard title="İzin Formu Dolduranlar">
                    {leaveForms.length > 0 ? (
                        <div className="stat-chart-wrap">
                            <Bar
                                data={buildBarData(leaveForms, 'full_name', 'form_count', 'Form', '#8b5cf6')}
                                options={BAR_OPTIONS((v) => `${v} form`)}
                            />
                        </div>
                    ) : (
                        <p className="stat-empty">Henüz veri yok.</p>
                    )}
                    <RankingList
                        items={leaveForms}
                        valueKey="form_count"
                        valueFormatter={(v) => `${v} form`}
                        emptyText="Henüz veri yok."
                    />
                </ChartCard>

                <ChartCard title="Durum Bildirimi Dolduranlar">
                    {statusForms.length > 0 ? (
                        <div className="stat-chart-wrap">
                            <Bar
                                data={buildBarData(statusForms, 'full_name', 'form_count', 'Form', '#ef4444')}
                                options={BAR_OPTIONS((v) => `${v} form`)}
                            />
                        </div>
                    ) : (
                        <p className="stat-empty">Henüz veri yok.</p>
                    )}
                    <RankingList
                        items={statusForms}
                        valueKey="form_count"
                        valueFormatter={(v) => `${v} form`}
                        emptyText="Henüz veri yok."
                    />
                </ChartCard>

                <ChartCard title="En Uzun Süren Üretim">
                    {longestPart && longestPart.part_name ? (
                        <div className="stat-longest-part">
                            <div className="stat-longest-part-name">{longestPart.part_name}</div>
                            <div className="stat-longest-part-meta">
                                <span className="stat-longest-part-label">Resim No:</span>
                                <span className="stat-longest-part-value">{longestPart.drawing_number ?? '—'}</span>
                            </div>
                            <div className="stat-longest-part-meta">
                                <span className="stat-longest-part-label">Toplam Süre:</span>
                                <span className="stat-longest-part-value">{formatDuration(longestPart.total_seconds)}</span>
                            </div>
                        </div>
                    ) : (
                        <p className="stat-empty">Henüz tamamlanan üretim yok.</p>
                    )}
                </ChartCard>
            </div>
        </main>
    );
}
