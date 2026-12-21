import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import Icon from './Icon';
import { useAuth } from '../store/auth';
import { canManageStaff, roleLabel } from '../lib/roles';
import { logout } from '../lib/api';
import { deviceInfo } from '../lib/device';
import { usePending, usePendingPoller, onNewForms } from '../store/pending';
import { useToast } from './Toast';

const SECTIONS = [
  { title: 'Genel', items: [
    { to: '/', label: 'Dashboard', icon: 'dashboard', end: true },
    { to: '/uretim', label: 'Üretim Takibi', icon: 'factory' },
  ] },
  { title: 'Yönetim', items: [
    { to: '/calisanlar', label: 'Çalışan Yönetimi', icon: 'users' },
    { to: '/yetkililer', label: 'Yetkili Yönetimi', icon: 'shield', staffOnly: true },
    { to: '/formlar', label: 'Form Yönetimi', icon: 'file', badge: 'forms' },
    { to: '/parcalar', label: 'Parça Yönetimi', icon: 'box' },
    { to: '/makinalar', label: 'Makina Yönetimi', icon: 'cog' },
  ] },
  { title: 'Raporlar', items: [
    { to: '/rapor/haftalik', label: 'Haftalık Raporlar', icon: 'calendar' },
    { to: '/rapor/aylik', label: 'Aylık Raporlar', icon: 'chart' },
  ] },
];

export default function Sidebar() {
  const user = useAuth((s) => s.user);
  const token = useAuth((s) => s.token);
  const signOut = useAuth((s) => s.signOut);
  const nav = useNavigate();
  const [ver, setVer] = useState('');
  const pending = usePending((s) => s.total);
  const toast = useToast();
  usePendingPoller();
  useEffect(() => onNewForms((n) => toast(n > 1 ? `${n} yeni form geldi.` : 'Yeni form geldi.', 'success')), [toast]);
  useEffect(() => { deviceInfo().then((d) => setVer(d.version || '')); }, []);

  const doLogout = async () => {
    await logout(token);
    signOut(true);
    nav('/giris', { replace: true });
  };
  const initials = (user?.full_name || '?').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  return (
    <aside className="sidebar no-print">
      <div className="sidebar-logo">
        <img className="brand-img" src="./assets/logo.png" alt="Üçler Makina" />
        <div><b>Üçler Makina</b><small>QR Takip</small></div>
      </div>
      <nav>
        {SECTIONS.map((sec) => (
          <div key={sec.title} className="nav-section">
            <div className="nav-title">{sec.title}</div>
            {sec.items.filter((i) => !i.staffOnly || canManageStaff(user?.role)).map((i) => (
              <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}>
                <Icon name={i.icon} size={18} /> <span>{i.label}</span>
                {i.badge === 'forms' && pending > 0 && <span className="nav-badge" title="İncelenmeyi bekleyen form">{pending > 99 ? '99+' : pending}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      {ver && <div className="app-version">Sürüm v{ver}</div>}
      <div className="sidebar-user">
        <div className="avatar">{initials}</div>
        <div className="su-info"><b>{user?.full_name}</b><small>{roleLabel(user?.role)}</small></div>
        <button className="icon-btn" title="Çıkış yap" onClick={doLogout}><Icon name="logout" size={17} /></button>
      </div>
    </aside>
  );
}
