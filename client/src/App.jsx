import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import AppShell from './components/layout/AppShell';
import UserAuthPage from './features/auth/UserAuthPage';
import AdminLoginPage from './features/auth/AdminLoginPage';
import UserDashboard from './features/user-dashboard/UserDashboard';
import AdminDashboard from './features/admin-dashboard/AdminDashboard';

function AppContent() {
  const { user, portal, loading, syncPortal } = useAuth();
  const [userTab, setUserTab] = useState('dashboard');
  const [adminTab, setAdminTab] = useState('admin-overview');

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-sm font-semibold text-slate-500 animate-pulse">
          Connecting to JobTracker...
        </div>
      </div>
    );
  }

  if (portal === 'admin') {
    if (!user || user.role !== 'admin') {
      return <AdminLoginPage onSwitchToUser={() => syncPortal('user')} />;
    }
    return (
      <AppShell mode="admin" activeTab={adminTab} onTabChange={setAdminTab}>
        <AdminDashboard activeTab={adminTab} onTabChange={setAdminTab} />
      </AppShell>
    );
  }

  if (!user || user.role === 'admin') {
    return <UserAuthPage onSwitchToAdmin={() => syncPortal('admin')} />;
  }

  return (
    <AppShell mode="user" activeTab={userTab} onTabChange={setUserTab}>
      <UserDashboard activeTab={userTab} onTabChange={setUserTab} />
    </AppShell>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ToastProvider>
  );
}
