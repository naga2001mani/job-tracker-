import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import AppShell from './components/layout/AppShell';
import UserAuthPage from './features/auth/UserAuthPage';
import AdminLoginPage from './features/auth/AdminLoginPage';
import UserDashboard from './features/user-dashboard/UserDashboard';
import AdminDashboard from './features/admin-dashboard/AdminDashboard';

function getInitialPortal() {
  return window.location.pathname.startsWith('/admin') ? 'admin' : 'user';
}

function AppContent() {
  const { user, loading } = useAuth();
  const [portal, setPortal] = useState(getInitialPortal);
  const [userTab, setUserTab] = useState('dashboard');
  const [adminTab, setAdminTab] = useState('admin-overview');

  useEffect(() => {
    const onPopState = () => setPortal(getInitialPortal());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigatePortal = (nextPortal) => {
    setPortal(nextPortal);
    const targetPath = nextPortal === 'admin' ? '/admin/login' : '/login';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-sm font-semibold text-slate-500 animate-pulse">
          Connecting to JobTracker...
        </div>
      </div>
    );
  }

  if (!user) {
    if (portal === 'admin') {
      return <AdminLoginPage onSwitchToUser={() => navigatePortal('user')} />;
    }
    return <UserAuthPage onSwitchToAdmin={() => navigatePortal('admin')} />;
  }

  if (user.role === 'admin') {
    return (
      <AppShell mode="admin" activeTab={adminTab} onTabChange={setAdminTab}>
        <AdminDashboard activeTab={adminTab} onTabChange={setAdminTab} />
      </AppShell>
    );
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
