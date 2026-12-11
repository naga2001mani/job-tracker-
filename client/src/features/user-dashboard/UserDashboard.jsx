import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Layers,
  Send,
  RefreshCw,
  Video,
  XCircle,
  Trophy,
  Plus,
  Search,
  LayoutGrid,
  Table2,
  Kanban,
  Sparkles,
  Target,
} from 'lucide-react';
import { applicationsAPI, tasksAPI, analyticsAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { APPLICATION_STATUSES, INTEREST_OPTIONS } from '../../constants/statuses';
import { StatCard, ConfirmModal, LoadingSkeleton } from '../../components/ui/Primitives';
import ApplicationGrid from './ApplicationGrid';
import ApplicationTable from './ApplicationTable';
import ApplicationBoard from './ApplicationBoard';
import JobDetailModal from './JobDetailModal';
import TaskCalendarRail from './TaskCalendarRail';
import UserAnalytics from './UserAnalytics';

export default function UserDashboard({ activeTab, onTabChange }) {
  const { showToast } = useToast();
  const [applications, setApplications] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table' | 'board'
  const [statusFilter, setStatusFilter] = useState('all');
  const [interestFilter, setInterestFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);
  const [defaultModalStatus, setDefaultModalStatus] = useState('applied');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [appsRes, tasksRes, analyticsRes] = await Promise.all([
        applicationsAPI.list(),
        tasksAPI.list(),
        analyticsAPI.userSummary(),
      ]);
      setApplications(appsRes.data);
      setTasks(tasksRes.data);
      setAnalytics(analyticsRes.data);
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to load workspace data', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    Promise.all([applicationsAPI.list(), tasksAPI.list(), analyticsAPI.userSummary()])
      .then(([appsRes, tasksRes, analyticsRes]) => {
        if (!active) return;
        setApplications(appsRes.data);
        setTasks(tasksRes.data);
        setAnalytics(analyticsRes.data);
      })
      .catch((err) => {
        if (active) showToast(err.response?.data?.error || 'Failed to load workspace data', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const counts = useMemo(() => {
    const c = {
      total: applications.length,
      bookmarked: 0,
      applied: 0,
      'in-process': 0,
      interview: 0,
      negotiating: 0,
      offer: 0,
      rejected: 0,
      withdrawing: 0,
    };
    for (const app of applications) {
      if (c[app.status] !== undefined) c[app.status] += 1;
    }
    return c;
  }, [applications]);

  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      if (statusFilter !== 'all' && app.status !== statusFilter) return false;
      if (interestFilter !== 'all' && (app.interest || 'considering') !== interestFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const haystack = [
          app.company,
          app.role,
          app.location,
          app.notes,
          ...(Array.isArray(app.tags) ? app.tags : []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [applications, statusFilter, interestFilter, searchQuery]);

  const handleSaveApplication = async (payload) => {
    if (editingApp) {
      await applicationsAPI.update(editingApp._id, payload);
      showToast('Application updated');
    } else {
      await applicationsAPI.create(payload);
      showToast('Application added');
    }
    await loadAll();
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await applicationsAPI.remove(deleteTarget._id);
      showToast(`Deleted ${deleteTarget.company}`);
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      showToast(err.response?.data?.error || 'Delete failed', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleQuickRate = async (app, rating) => {
    try {
      await applicationsAPI.update(app._id, { excitementLevel: rating });
      setApplications((prev) =>
        prev.map((a) => (a._id === app._id ? { ...a, excitementLevel: rating } : a))
      );
      showToast(`Rated ${app.company} ${rating}/5`);
    } catch {
      showToast('Could not update rating', 'error');
    }
  };

  const handleStatusMove = async (app, newStatus) => {
    if (app.status === newStatus) return;
    try {
      await applicationsAPI.update(app._id, { status: newStatus });
      showToast(`Moved ${app.company} to ${newStatus}`);
      await loadAll();
    } catch {
      showToast('Could not update status', 'error');
    }
  };

  const handleSeedSamples = async () => {
    try {
      await applicationsAPI.seedSamples();
      showToast('Sample applications & tasks loaded');
      await loadAll();
    } catch {
      showToast('Could not load sample data', 'error');
    }
  };

  const handleAddTask = async (payload) => {
    await tasksAPI.create(payload);
    showToast('Task added');
    await loadAll();
  };

  const handleToggleTask = async (task) => {
    await tasksAPI.update(task._id, { completed: !task.completed });
    await loadAll();
  };

  const handleDeleteTask = async (task) => {
    await tasksAPI.remove(task._id);
    showToast('Task removed');
    await loadAll();
  };

  if (activeTab === 'analytics') {
    return <UserAnalytics analytics={analytics} />;
  }

  if (activeTab === 'tasks') {
    return (
      <div className="max-w-3xl space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tasks & Follow-Up Schedule</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track follow-ups, interview prep milestones, and recent application activity
          </p>
        </div>
        <TaskCalendarRail
          tasks={tasks}
          recentActivity={analytics?.recentActivity || []}
          onAddTask={handleAddTask}
          onToggleTask={handleToggleTask}
          onDeleteTask={handleDeleteTask}
        />
      </div>
    );
  }

  const weeklyCurrent = analytics?.weeklyProgress?.current || 0;
  const weeklyGoal = analytics?.weeklyProgress?.goal || 5;
  const weeklyPct = Math.min(100, Math.round((weeklyCurrent / weeklyGoal) * 100));

  return (
    <div className="grid grid-cols-1 2xl:grid-cols-[1fr_320px] gap-6 items-start">
      <div className="space-y-6 min-w-0">
        {/* Top Command Header & Weekly Goal (Screens 1 & 5) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Applications</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Track roles, manage interview stages, and stay on top of weekly application goals
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 flex items-center gap-3">
              <Target className="w-4 h-4 text-orange-600 shrink-0" />
              <div>
                <div className="flex items-center justify-between gap-3 text-[11px] font-semibold text-slate-700">
                  <span>Weekly Goal</span>
                  <span>
                    {weeklyCurrent}/{weeklyGoal}
                  </span>
                </div>
                <div className="w-28 h-1.5 bg-slate-100 rounded-full mt-1 overflow-hidden">
                  <div
                    className="h-full bg-orange-600 rounded-full transition-all"
                    style={{ width: `${weeklyPct}%` }}
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingApp(null);
                setDefaultModalStatus('interview');
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2.5 text-xs font-semibold shadow-xs"
            >
              <Video className="w-4 h-4 text-violet-600" />
              <span>Add Interview</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingApp(null);
                setDefaultModalStatus('applied');
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 text-xs font-semibold shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add Job</span>
            </button>
          </div>
        </div>

        {/* 6-Card KPI Strip inspired by Screen 1 */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard
            icon={Layers}
            label="Total"
            value={counts.total}
            active={statusFilter === 'all'}
            onClick={() => setStatusFilter('all')}
          />
          <StatCard
            icon={Send}
            label="Applied"
            value={counts.applied}
            valueColorClass="text-blue-600"
            iconBgClass="bg-blue-50 text-blue-600"
            active={statusFilter === 'applied'}
            onClick={() => setStatusFilter('applied')}
          />
          <StatCard
            icon={RefreshCw}
            label="In Process"
            value={counts['in-process']}
            valueColorClass="text-amber-600"
            iconBgClass="bg-amber-50 text-amber-600"
            active={statusFilter === 'in-process'}
            onClick={() => setStatusFilter('in-process')}
          />
          <StatCard
            icon={Video}
            label="Interviews"
            value={counts.interview}
            valueColorClass="text-violet-600"
            iconBgClass="bg-violet-50 text-violet-600"
            active={statusFilter === 'interview'}
            onClick={() => setStatusFilter('interview')}
          />
          <StatCard
            icon={XCircle}
            label="Rejected"
            value={counts.rejected}
            valueColorClass="text-rose-600"
            iconBgClass="bg-rose-50 text-rose-600"
            active={statusFilter === 'rejected'}
            onClick={() => setStatusFilter('rejected')}
          />
          <StatCard
            icon={Trophy}
            label="Offers"
            value={counts.offer}
            valueColorClass="text-emerald-600"
            iconBgClass="bg-emerald-50 text-emerald-600"
            active={statusFilter === 'offer'}
            onClick={() => setStatusFilter('offer')}
          />
        </div>

        {/* Filters, Interest Toggle, Search & View Switcher (Screens 1, 2, 3) */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                statusFilter === 'all'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              All ({counts.total})
            </button>
            {APPLICATION_STATUSES.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setStatusFilter(s.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  statusFilter === s.key
                    ? s.pillActiveClass
                    : `${s.badgeClass} opacity-85 hover:opacity-100`
                }`}
              >
                {s.label} ({counts[s.key] || 0})
              </button>
            ))}
          </div>

          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 pt-1">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                aria-label="Search applications"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by company, position, location, or tech tags..."
                className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                aria-label="Filter by interest"
                value={interestFilter}
                onChange={(e) => setInterestFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <option value="all">Interest: All</option>
                {INTEREST_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <div className="inline-flex rounded-xl border border-slate-200 p-1 bg-slate-50">
                {[
                  { id: 'grid', label: 'Cards', icon: LayoutGrid },
                  { id: 'table', label: 'Table', icon: Table2 },
                  { id: 'board', label: 'Board', icon: Kanban },
                ].map((v) => {
                  const Icon = v.icon;
                  const active = viewMode === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setViewMode(v.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        active ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{v.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Workspace View */}
        {loading ? (
          <LoadingSkeleton rows={6} />
        ) : applications.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
            <h3 className="text-base font-bold text-slate-800">Start tracking your job search</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Add your first job application manually, paste an email snippet, or load sample applications to explore Cards, Table, Kanban Board, and Analytics.
            </p>
            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setEditingApp(null);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 text-white px-4 py-2 text-xs font-semibold hover:bg-indigo-700"
              >
                <Plus className="w-4 h-4" />
                <span>Add Application</span>
              </button>
              <button
                type="button"
                onClick={handleSeedSamples}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 px-4 py-2 text-xs font-semibold"
              >
                <Sparkles className="w-4 h-4 text-violet-600" />
                <span>Load Sample Jobs</span>
              </button>
            </div>
          </div>
        ) : viewMode === 'grid' ? (
          <ApplicationGrid
            applications={filteredApplications}
            onEdit={(app) => {
              setEditingApp(app);
              setModalOpen(true);
            }}
            onDelete={(app) => setDeleteTarget(app)}
          />
        ) : viewMode === 'table' ? (
          <ApplicationTable
            applications={filteredApplications}
            onEdit={(app) => {
              setEditingApp(app);
              setModalOpen(true);
            }}
            onDelete={(app) => setDeleteTarget(app)}
            onQuickRate={handleQuickRate}
          />
        ) : (
          <ApplicationBoard
            applications={filteredApplications}
            onEdit={(app) => {
              setEditingApp(app);
              setModalOpen(true);
            }}
            onStatusMove={handleStatusMove}
            onAddWithStatus={(statusKey) => {
              setEditingApp(null);
              setDefaultModalStatus(statusKey);
              setModalOpen(true);
            }}
          />
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onTabChange('analytics')}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View full Analytics & Trends →
          </button>
        </div>
      </div>

      {/* Right Productivity Rail (Screen 5) */}
      <TaskCalendarRail
        tasks={tasks}
        recentActivity={analytics?.recentActivity || []}
        onAddTask={handleAddTask}
        onToggleTask={handleToggleTask}
        onDeleteTask={handleDeleteTask}
      />

      <JobDetailModal
        open={modalOpen}
        initialData={editingApp}
        defaultStatus={defaultModalStatus}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveApplication}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Application"
        message={`Are you sure you want to delete ${deleteTarget?.company} — ${deleteTarget?.role}? This cannot be undone.`}
        confirmLabel="Delete Application"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
