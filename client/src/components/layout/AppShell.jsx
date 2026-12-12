import { useState } from 'react';
import {
  Briefcase,
  LayoutDashboard,
  BarChart3,
  CalendarCheck,
  Users,
  FileSpreadsheet,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Bell,
  Settings,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AppShell({
  activeTab,
  onTabChange,
  mode = 'user',
  notifications = [],
  children,
}) {
  const { user, logout, updateProfile, syncPortal } = useAuth();
  const { showToast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [goalInput, setGoalInput] = useState(user?.weeklyGoal || 5);
  const [nameInput, setNameInput] = useState(user?.name || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const userNav = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'tasks', label: 'Tasks & Schedule', icon: CalendarCheck },
  ];

  const adminNav = [
    { id: 'admin-overview', label: 'Platform Overview', icon: LayoutDashboard },
    { id: 'admin-users', label: 'Users CRUD', icon: Users },
    { id: 'admin-applications', label: 'All Applications CRUD', icon: FileSpreadsheet },
    { id: 'admin-audit', label: 'Audit Logs', icon: ShieldCheck },
  ];

  const navItems = mode === 'admin' ? adminNav : userNav;

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile({ name: nameInput, weeklyGoal: Number(goalInput) });
      showToast('Profile settings saved');
      setProfileOpen(false);
    } catch (err) {
      showToast(err.response?.data?.error || 'Could not update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Dark top brand bar inspired by Screen 1 */}
      <header className="sticky top-0 z-30 bg-slate-900 text-white border-b border-slate-800 h-14 px-4 lg:px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:bg-slate-800"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-xs">
              <Briefcase className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold tracking-tight text-base">JobTracker</span>
            <span
              className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                mode === 'admin'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                  : 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/30'
              }`}
            >
              {mode === 'admin' ? 'Admin Console' : 'User Workspace'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => syncPortal(mode === 'admin' ? 'user' : 'admin')}
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
            <span>{mode === 'admin' ? 'User Portal' : 'Admin Portal'}</span>
          </button>

          <div className="relative">
            <button
              type="button"
              aria-label="Open notifications"
              onClick={() => setNotifOpen(!notifOpen)}
              className="relative p-2 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <Bell className="w-4 h-4" />
              {notifications.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white text-slate-800 rounded-xl shadow-xl border border-slate-200 p-3 z-40">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="text-xs font-semibold text-slate-900">Alerts & Deadlines</span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-slate-400 hover:text-slate-600"
                  >
                    Close
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">No urgent alerts right now.</p>
                ) : (
                  <ul className="mt-2 space-y-2 max-h-56 overflow-y-auto">
                    {notifications.map((n, idx) => (
                      <li key={idx} className="text-xs bg-slate-50 rounded-lg p-2 border border-slate-100">
                        <p className="font-medium text-slate-800">{n.title}</p>
                        {n.subtitle && <p className="text-slate-500 mt-0.5">{n.subtitle}</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setNameInput(user?.name || '');
              setGoalInput(user?.weeklyGoal || 5);
              setProfileOpen(true);
            }}
            className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-xs font-medium text-slate-200"
          >
            <Settings className="w-3.5 h-3.5 text-slate-400" />
            <span>{user?.name || user?.username}</span>
            <span className="text-slate-400">(@{user?.username})</span>
          </button>

          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Left Navigation Sidebar inspired by Screens 4 & 5 */}
        <aside
          className={`${
            mobileOpen ? 'fixed inset-y-14 left-0 z-30 block' : 'hidden'
          } lg:block w-60 shrink-0 bg-white border-r border-slate-200 p-4`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-3 mb-2">
            {mode === 'admin' ? 'Administration' : 'Workspace'}
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onTabChange(item.id);
                    setMobileOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 border-l-4 border-indigo-600'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-8 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70">
            <div className="text-xs font-semibold text-slate-800">Signed in as</div>
            <div className="text-xs text-slate-600 mt-1 truncate">{user?.email}</div>
            <div className="mt-2 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white border border-slate-200 text-slate-700 capitalize">
              Role: {user?.role}
            </div>
          </div>
        </aside>

        {/* Main workspace content */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {/* Quick Profile / Weekly Goal Settings Modal */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Account Settings</h3>
              <button
                type="button"
                aria-label="Close account settings"
                onClick={() => setProfileOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label htmlFor="profile-name" className="block text-xs font-medium text-slate-600 mb-1">
                Display Name
              </label>
              <input
                id="profile-name"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </div>
            {mode !== 'admin' && (
              <div>
                <label htmlFor="profile-goal" className="block text-xs font-medium text-slate-600 mb-1">
                  Weekly Application Goal
                </label>
                <input
                  id="profile-goal"
                  type="number"
                  min={1}
                  max={100}
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-60"
              >
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
