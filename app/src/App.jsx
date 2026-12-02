import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import TitleBar from './components/TitleBar';
import Sidebar from './components/Sidebar';
import { ToastProvider } from './components/Toast';
import UpdateNotification from './components/UpdateNotification';
import { useAuthStore } from './store/authStore';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import StatisticsPage from './pages/StatisticsPage';
import WorkersPage from './pages/WorkersPage';
import MachinesPage from './pages/MachinesPage';
import PartsPage from './pages/PartsPage';
import AdminsPage from './pages/AdminsPage';
import CompletedOperationsPage from './pages/CompletedOperationsPage';
import ComingSoonPage from './pages/ComingSoonPage';
import './styles/layout.css';

function ProtectedLayout() {
    return (
        <div className="app-shell">
            <TitleBar />
            <div className="app-body">
                <Sidebar />
                <main className="main-content">
                    <Routes>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/istatistikler" element={<StatisticsPage />} />
                        <Route path="/canli-uretim" element={<ComingSoonPage title="Canlı Üretim Takibi" />} />
                        <Route path="/calisanlar" element={<WorkersPage />} />
                        <Route path="/makinalar" element={<MachinesPage />} />
                        <Route path="/parcalar" element={<PartsPage />} />
                        <Route path="/yoneticiler" element={<AdminsPage />} />
                        <Route path="/mesai-bildirimleri" element={<ComingSoonPage title="Mesai Bildirimleri" />} />
                        <Route path="/izin-bildirimleri" element={<ComingSoonPage title="İzin Bildirimleri" />} />
                        <Route path="/durum-bildirimleri" element={<ComingSoonPage title="Durum Bildirimleri" />} />
                        <Route path="/gecmis-uretimler" element={<CompletedOperationsPage />} />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </main>
            </div>
        </div>
    );
}

function AuthGuard() {
    const user = useAuthStore((s) => s.user);
    const token = useAuthStore((s) => s.token);

    if (!user || !token) {
        return <Navigate to="/giris" replace />;
    }
    return <ProtectedLayout />;
}

export default function App() {
    return (
        <ToastProvider>
            <HashRouter>
                <Routes>
                    <Route path="/giris" element={<LoginPage />} />
                    <Route path="/*" element={<AuthGuard />} />
                </Routes>
            </HashRouter>
            <UpdateNotification />
        </ToastProvider>
    );
}