import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import '../styles/sidebar.css';

function LogoutIcon() {
    return (
        <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1={21} y1={12} x2={9} y2={12} />
        </svg>
    );
}

const NAV_ITEMS = [
    {
        group: 'Genel',
        items: [
            {
                to: '/',
                label: 'Ana Sayfa',
                icon: (
                    <>
                        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                        <path d="M9 22V12h6v10" />
                    </>
                ),
            },
            {
                to: '/istatistikler',
                label: 'İstatistikler',
                icon: (
                    <>
                        <line x1={18} y1={20} x2={18} y2={10} />
                        <line x1={12} y1={20} x2={12} y2={4} />
                        <line x1={6} y1={20} x2={6} y2={14} />
                    </>
                ),
            },
            {
                to: '/canli-uretim',
                label: 'Canlı Üretim Takibi',
                icon: (
                    <>
                        <circle cx={12} cy={12} r={10} />
                        <polyline points="12 6 12 12 16 14" />
                    </>
                ),
            },
        ],
    },
    {
        group: 'Yönetim',
        items: [
            {
                to: '/calisanlar',
                label: 'Çalışan Yönetimi',
                icon: (
                    <>
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx={9} cy={7} r={4} />
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </>
                ),
            },
            {
                to: '/makinalar',
                label: 'Makina Yönetimi',
                icon: (
                    <>
                        <circle cx={12} cy={12} r={3} />
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </>
                ),
            },
            {
                to: '/parcalar',
                label: 'Parça Yönetimi',
                icon: (
                    <>
                        <polygon points="12 2 2 7 12 12 22 7 12 2" />
                        <polyline points="2 17 12 22 22 17" />
                        <polyline points="2 12 12 17 22 12" />
                    </>
                ),
            },
            {
                to: '/yoneticiler',
                label: 'Yöneticiler',
                icon: (
                    <>
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </>
                ),
            },
        ],
    },
    {
        group: 'Bildirimler',
        items: [
            {
                to: '/mesai-bildirimleri',
                label: 'Mesai Bildirimleri',
                icon: (
                    <>
                        <rect x={3} y={4} width={18} height={18} rx={2} ry={2} />
                        <line x1={16} y1={2} x2={16} y2={6} />
                        <line x1={8} y1={2} x2={8} y2={6} />
                        <line x1={3} y1={10} x2={21} y2={10} />
                    </>
                ),
            },
            {
                to: '/izin-bildirimleri',
                label: 'İzin Bildirimleri',
                icon: (
                    <>
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1={9} y1={15} x2={15} y2={15} />
                    </>
                ),
            },
            {
                to: '/durum-bildirimleri',
                label: 'Durum Bildirimleri',
                icon: (
                    <>
                        <path d="M22 17H2a3 3 0 0 0 3-3V9a7 7 0 0 1 14 0v5a3 3 0 0 0 3 3z" />
                        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                    </>
                ),
            },
        ],
    },
    {
        group: 'Raporlar',
        items: [
            {
                to: '/gecmis-uretimler',
                label: 'Geçmiş Üretimler',
                icon: (
                    <>
                        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                    </>
                ),
            },
        ],
    },
];

export default function Sidebar() {
    const user = useAuthStore((s) => s.user);
    const signOut = useAuthStore((s) => s.signOut);
    const navigate = useNavigate();

    const handleSignOut = () => {
        signOut();
        navigate('/giris', { replace: true });
    };

    const initials = user?.full_name
        ? user.full_name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
        : 'Y';

    return (
        <aside className="sidebar" aria-label="Ana navigasyon">
            <div className="sidebar-logo">
                <img src="./assets/sidebar.png" alt="Üçler Makina" className="sidebar-logo-img" />
            </div>

            <nav className="sidebar-nav">
                {NAV_ITEMS.map((group, gi) => (
                    <React.Fragment key={group.group}>
                        {gi > 0 && <div className="sidebar-divider" role="separator" />}
                        <div className="sidebar-group">
                            <div className="sidebar-group-label">{group.group}</div>
                            <div className="sidebar-section">
                                {group.items.map((item) => (
                                    <NavLink
                                        key={item.to}
                                        to={item.to}
                                        end={item.to === '/'}
                                        className={({ isActive }) =>
                                            `sidebar-item${isActive ? ' active' : ''}`
                                        }
                                    >
                                        <span className="sidebar-item-icon" aria-hidden="true">
                                            <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                                                {item.icon}
                                            </svg>
                                        </span>
                                        <span className="sidebar-item-label">{item.label}</span>
                                    </NavLink>
                                ))}
                            </div>
                        </div>
                    </React.Fragment>
                ))}
            </nav>

            <div className="sidebar-footer">
                <div className="sidebar-user">
                    <div className="sidebar-avatar" aria-hidden="true">{initials}</div>
                    <div className="sidebar-user-info">
                        <div className="sidebar-user-name">{user?.full_name ?? 'Yönetici'}</div>
                        <div className="sidebar-user-role">Yönetici</div>
                    </div>
                    <button
                        className="sidebar-logout-btn"
                        onClick={handleSignOut}
                        aria-label="Çıkış yap"
                        title="Çıkış yap"
                    >
                        <LogoutIcon />
                    </button>
                </div>
            </div>
        </aside>
    );
}
