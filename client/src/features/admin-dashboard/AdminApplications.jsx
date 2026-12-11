import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2, Download } from 'lucide-react';
import { adminAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { APPLICATION_STATUSES } from '../../constants/statuses';
import { StatusBadge, StarRating, ConfirmModal } from '../../components/ui/Primitives';
import JobDetailModal from '../user-dashboard/JobDetailModal';

function escapeCsv(val) {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function AdminApplications() {
  const { showToast } = useToast();
  const [applications, setApplications] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [userFilter, setUserFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [appsRes, usersRes] = await Promise.all([
        adminAPI.listApplications({
          q: search || undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          userId: userFilter !== 'all' ? userFilter : undefined,
        }),
        adminAPI.listUsers(),
      ]);
      setApplications(appsRes.data);
      setUsers(usersRes.data);
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to load applications', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, userFilter, showToast]);

  useEffect(() => {
    let active = true;
    Promise.all([
      adminAPI.listApplications({
        q: search || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        userId: userFilter !== 'all' ? userFilter : undefined,
      }),
      adminAPI.listUsers(),
    ])
      .then(([appsRes, usersRes]) => {
        if (!active) return;
        setApplications(appsRes.data);
        setUsers(usersRes.data);
      })
      .catch((err) => {
        if (active) showToast(err.response?.data?.error || 'Failed to load applications', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, statusFilter, userFilter, showToast]);

  const handleSave = async (payload) => {
    if (editingApp) {
      await adminAPI.updateApplication(editingApp._id, payload);
      showToast('Application updated by admin');
    } else {
      await adminAPI.createApplication(payload);
      showToast('Application created by admin');
    }
    await loadData();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminAPI.deleteApplication(deleteTarget._id);
      showToast(`Deleted ${deleteTarget.company}`);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(err.response?.data?.error || 'Delete failed', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = () => {
    const headers = ['Company', 'Role', 'Owner Username', 'Location', 'Salary', 'Status', 'Date Applied'];
    const rows = applications.map((app) => [
      app.company,
      app.role,
      app.userId?.username || 'unassigned',
      app.location || '',
      app.salary || '',
      app.status,
      new Date(app.dateApplied || app.createdAt).toISOString().slice(0, 10),
    ]);
    const csv = [headers, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `job-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported CSV');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Global Applications (CRUD)</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create, inspect, reassign, update, delete, or export job applications across all users
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2.5 text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingApp(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 text-xs font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Application</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            aria-label="Search all applications"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, role, location, or skills..."
            className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
          />
        </div>

        <select
          aria-label="Filter applications by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="all">Status: All</option>
          {APPLICATION_STATUSES.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter applications by owner"
          value={userFilter}
          onChange={(e) => setUserFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="all">Owner: All Users</option>
          <option value="unassigned">Unassigned / Legacy</option>
          {users.map((u) => (
            <option key={u._id} value={u._id}>
              @{u.username} ({u.name})
            </option>
          ))}
        </select>
      </div>

      {/* Global Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Excitement</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400 text-xs">
                    Loading global applications...
                  </td>
                </tr>
              ) : applications.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400 text-xs">
                    No applications found.
                  </td>
                </tr>
              ) : (
                applications.map((app) => (
                  <tr key={app._id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3.5 font-semibold text-slate-900">{app.company}</td>
                    <td className="px-4 py-3.5 text-slate-700">{app.role}</td>
                    <td className="px-4 py-3.5 text-xs">
                      {app.userId ? (
                        <span className="font-medium text-slate-700">@{app.userId.username}</span>
                      ) : (
                        <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full font-medium">
                          Unassigned
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">{app.location || 'Remote'}</td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StarRating value={app.excitementLevel || 4} readonly />
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingApp(app);
                            setModalOpen(true);
                          }}
                          aria-label={`Edit ${app.company}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(app)}
                          aria-label={`Delete ${app.company}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <JobDetailModal
        open={modalOpen}
        initialData={editingApp}
        adminUsers={users}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Application Record"
        message={`Delete ${deleteTarget?.company} — ${deleteTarget?.role}? This permanently removes the record from MongoDB Atlas.`}
        confirmLabel="Delete Record"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
