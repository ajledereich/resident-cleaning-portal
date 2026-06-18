import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './components/auth/LoginPage';
import CleaningServices from './components/cleaning/CleaningServices';
import AdminPage from './components/admin/AdminPage';

function PortalHeader() {
  const { resident, logout } = useAuth();
  return (
    <header style={{
      background: '#fff', borderBottom: '0.5px solid #e0ddd6',
      padding: '0 2rem', height: '56px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    }}>
      <span style={{ fontWeight: 500, fontSize: '0.95rem', color: '#2C2C2A' }}>Resident Portal</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <span style={{ fontSize: '0.825rem', color: '#6b6b63' }}>
          {resident.firstName} {resident.lastName}
          {resident.buildingName && ` · ${resident.buildingName}`}
          {resident.unitNumber && ` · Unit ${resident.unitNumber}`}
        </span>
        <button onClick={logout} style={{
          background: 'transparent', border: '0.5px solid #c8c5bc',
          borderRadius: 7, padding: '5px 14px', fontSize: '0.8rem',
          cursor: 'pointer', color: '#2C2C2A', fontFamily: 'inherit',
        }}>Sign out</button>
      </div>
    </header>
  );
}

function AppContent() {
  const { isAuthenticated } = useAuth();
  const isAdmin = window.location.pathname.startsWith('/admin');

  if (isAdmin) return <AdminPage />;
  if (!isAuthenticated) return <LoginPage />;
  return (
    <>
      <PortalHeader />
      <CleaningServices />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
