import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import TitleBar from './components/TitleBar';
import Sidebar from './components/Sidebar';
import { ToastProvider } from './components/Toast';
import { useAuth } from './store/auth';
import { canManageStaff, canUseDesktop } from './lib/roles';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ProductionPage from './pages/ProductionPage';
import UsersPage from './pages/UsersPage';
import FormsPage from './pages/FormsPage';
import PartsPage from './pages/PartsPage';
import MachinesPage from './pages/MachinesPage';
import ReportsPage from './pages/ReportsPage';
import UpdateBanner from './components/UpdateBanner';

function Shell() {
  const user = useAuth((s) => s.user);
  return (
    <div className="app-shell">
      <TitleBar />
      <div className="app-body">
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/uretim" element={<ProductionPage />} />
            <Route path="/calisanlar" element={<UsersPage scope="worker" />} />
            <Route path="/yetkililer" element={canManageStaff(user.role) ? <UsersPage scope="staff" /> : <Navigate to="/" replace />} />
            <Route path="/formlar" element={<FormsPage />} />
            <Route path="/parcalar" element={<PartsPage />} />
            <Route path="/makinalar" element={<MachinesPage />} />
            <Route path="/rapor/haftalik" element={<ReportsPage mode="week" key="w" />} />
            <Route path="/rapor/aylik" element={<ReportsPage mode="month" key="m" />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function Guard() {
  const user = useAuth((s) => s.user);
  const token = useAuth((s) => s.token);
  if (!user || !token || !canUseDesktop(user.role)) return <Navigate to="/giris" replace />;
  return <Shell />;
}

export default function App() {
  return (
    <ToastProvider>
      <HashRouter>
        <Routes>
          <Route path="/giris" element={<LoginPage />} />
          <Route path="/*" element={<Guard />} />
        </Routes>
      </HashRouter>
      <UpdateBanner />
    </ToastProvider>
  );
}
