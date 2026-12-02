import React, { useEffect, useState } from 'react';
import { useToast } from '../components/Toast';
import {
    getAllWorkers,
    getAllMachines,
    getAllParts,
    getActiveOperations,
    getCompletedOperations,
} from '../services/adminService';
import '../styles/layout.css';
import '../styles/home.css';

function StatIcon({ children, className }) {
    return (
        <div className={`stat-card-icon ${className}`} aria-hidden="true">
            <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                {children}
            </svg>
        </div>
    );
}

function StatCard({ label, value, sub, iconClass, icon, loading }) {
    if (loading) {
        return <div className="skeleton skeleton-stat" aria-hidden="true" />;
    }
    return (
        <div className="stat-card">
            <div className="stat-card-header">
                <span className="stat-card-label">{label}</span>
                <StatIcon className={iconClass}>{icon}</StatIcon>
            </div>
            <div className="stat-card-value">{value}</div>
            {sub && <div className="stat-card-sub">{sub}</div>}
        </div>
    );
}

function formatDate(dateString) {
    const d = new Date(dateString);
    return (
        d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
        ' ' +
        d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
    );
}

export default function HomePage() {
    const toast = useToast();
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        workers: 0,
        machines: 0,
        parts: 0,
        activeOps: 0,
        completedOps: 0,
    });
    const [activeOps, setActiveOps] = useState([]);

    useEffect(() => {
        let cancelled = false;

        async function load() {
            const [workers, machines, parts, active, completed] = await Promise.all([
                getAllWorkers(),
                getAllMachines(),
                getAllParts(),
                getActiveOperations(),
                getCompletedOperations(),
            ]);

            if (cancelled) return;

            if (workers.error) toast(workers.error, 'error');
            if (machines.error) toast(machines.error, 'error');
            if (parts.error) toast(parts.error, 'error');
            if (active.error) toast(active.error, 'error');
            if (completed.error) toast(completed.error, 'error');

            setStats({
                workers: workers.data?.length ?? 0,
                machines: machines.data?.length ?? 0,
                parts: parts.data?.length ?? 0,
                activeOps: active.data?.length ?? 0,
                completedOps: completed.data?.length ?? 0,
            });

            setActiveOps((active.data ?? []).slice(0, 8));
            setLoading(false);
        }

        load();
        return () => { cancelled = true; };
    }, []);

    return (
        <div className="page">
            <div className="page-header">
                <h1 className="page-title">Ana Sayfa</h1>
                <p className="page-subtitle">Genel bakış ve özet bilgiler</p>
            </div>

            <div className="stat-grid">
                <StatCard
                    label="Çalışanlar"
                    value={stats.workers}
                    sub="Kayıtlı çalışan"
                    iconClass="stat-icon-blue"
                    loading={loading}
                    icon={
                        <>
                            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                            <circle cx={9} cy={7} r={4} />
                            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                        </>
                    }
                />
                <StatCard
                    label="Makinalar"
                    value={stats.machines}
                    sub="Kayıtlı makina"
                    iconClass="stat-icon-cyan"
                    loading={loading}
                    icon={
                        <>
                            <circle cx={12} cy={12} r={3} />
                            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                        </>
                    }
                />
                <StatCard
                    label="Parçalar"
                    value={stats.parts}
                    sub="Kayıtlı parça"
                    iconClass="stat-icon-orange"
                    loading={loading}
                    icon={
                        <>
                            <polygon points="12 2 2 7 12 12 22 7 12 2" />
                            <polyline points="2 17 12 22 22 17" />
                            <polyline points="2 12 12 17 22 12" />
                        </>
                    }
                />
                <StatCard
                    label="Aktif Üretimler"
                    value={stats.activeOps}
                    sub="Devam eden işlem"
                    iconClass="stat-icon-green"
                    loading={loading}
                    icon={
                        <>
                            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                        </>
                    }
                />
                <StatCard
                    label="Tamamlanan"
                    value={stats.completedOps}
                    sub="Toplam tamamlanan"
                    iconClass="stat-icon-blue"
                    loading={loading}
                    icon={
                        <>
                            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                            <polyline points="22 4 12 14.01 9 11.01" />
                        </>
                    }
                />
            </div>

            <div className="home-section">
                <h2 className="home-section-title">Aktif Üretimler</h2>
                {loading ? (
                    <div className="activity-list">
                        {[...Array(4)].map((_, i) => (
                            <div key={i} className="skeleton skeleton-row" aria-hidden="true" />
                        ))}
                    </div>
                ) : activeOps.length === 0 ? (
                    <div className="activity-item">
                        <span className="activity-meta">Aktif üretim bulunmuyor.</span>
                    </div>
                ) : (
                    <div className="activity-list">
                        {activeOps.map((op) => {
                            const isContinue = op.last_action === 'continue';
                            const dotColor = isContinue ? 'var(--color-warning)' : 'var(--color-success)';
                            return (
                                <div key={op.id} className="activity-item">
                                    <div className="activity-dot" style={{ backgroundColor: dotColor }} aria-hidden="true" />
                                    <div className="activity-info">
                                        <div className="activity-name">{op.part_name}</div>
                                        <div className="activity-meta">{op.worker_name} — {op.machine_name}</div>
                                    </div>
                                    <div className="activity-time">{formatDate(op.updated_at)}</div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}