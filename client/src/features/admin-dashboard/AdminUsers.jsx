import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2, Eye, X, Shield } from 'lucide-react';
import { adminAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ConfirmModal, StatusBadge } from '../../components/ui/Primitives';

const EMPTY_USER_FORM = {
  name: '',
  username: '',
  email: '',
  password: '',
  role: 'user',
  status: 'active',
  weeklyGoal: 5,
};

export default function AdminUsers() {
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(EMPTY_USER_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [inspectData, setInspectData] = useState(null);
  const [inspectLoading, setInspectLoading] = useState(false);

  const loadUsers = useCallback(async () => {
    try {
      const res = await adminAPI.listUsers({
        q: search || undefined,
        role: roleFilter !== 'all' ? roleFilter : undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      });
      setUsers(res.data);
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter, showToast]);

  useEffect(() => {
    let active = true;
    adminAPI
      .listUsers({
        q: search || undefined,
        role: roleFilter !== 'all' ? roleFilter : undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      })
      .then((res) => {
        if (active) setUsers(res.data);
      })
      .catch((err) => {
        if (active) showToast(err.response?.data?.error || 'Failed to load users', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, roleFilter, statusFilter, showToast]);

  const openCreate = () => {
    setEditingUser(null);
    setForm(EMPTY_USER_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (user) => {
    setEditingUser(user);
    setForm({
      name: user.name || '',
      username: user.username || '',
      email: user.email || '',
      password: '',
      role: user.role || 'user',
      status: user.status || 'active',
      weeklyGoal: user.weeklyGoal || 5,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleInspect = async (user) => {
    setInspectLoading(true);
    setInspectData({ user, applications: [], tasks: [] });
    try {
      const res = await adminAPI.getUser(user._id);
      setInspectData(res.data);
    } catch {
      showToast('Could not load user details', 'error');
    } finally {
      setInspectLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim() || !form.username.trim() || !form.email.trim()) {
      setFormError('Name, username, and email are required.');
      return;
    }
    if (!editingUser && (!form.password || form.password.length < 6)) {
      setFormError('Password (at least 6 characters) is required for new users.');
      return;
    }

    setSaving(true);
    try {
      if (editingUser) {
        const payload = {
          name: form.name.trim(),
          username: form.username.trim(),
          email: form.email.trim(),
          role: form.role,
          status: form.status,
          weeklyGoal: Number(form.weeklyGoal) || 5,
        };
        if (form.password) payload.password = form.password;
        await adminAPI.updateUser(editingUser._id, payload);
        showToast(`Updated user @${form.username}`);
      } else {
        await adminAPI.createUser({
          ...form,
          weeklyGoal: Number(form.weeklyGoal) || 5,
        });
        showToast(`Created user @${form.username}`);
      }
      setModalOpen(false);
      await loadUsers();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Could not save user.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminAPI.deleteUser(deleteTarget._id);
      showToast(`Deleted user @${deleteTarget.username}`);
      setDeleteTarget(null);
      await loadUsers();
    } catch (err) {
      showToast(err.response?.data?.error || 'Delete failed', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">User Management (CRUD)</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create, inspect, edit roles/passwords, suspend, or remove registered accounts
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 text-xs font-semibold shadow-sm self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Add User</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            aria-label="Search users"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, username, or email..."
            className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
          />
        </div>
        <select
          aria-label="Filter users by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="all">Role: All</option>
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </select>
        <select
          aria-label="Filter users by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="all">Status: All</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Applications</th>
                <th className="px-4 py-3">Goal / Wk</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400 text-xs">
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400 text-xs">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                        <span>{u.name}</span>
                        {u.isPrimaryAdmin && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                            <Shield className="w-3 h-3" /> Primary
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">@{u.username}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 text-xs">{u.email}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          u.role === 'admin'
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-800">{u.applicationCount}</td>
                    <td className="px-4 py-3.5 text-slate-600 text-xs">{u.weeklyGoal}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          u.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleInspect(u)}
                          aria-label={`Inspect ${u.username}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          aria-label={`Edit ${u.username}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={u.isPrimaryAdmin}
                          onClick={() => setDeleteTarget(u)}
                          aria-label={`Delete ${u.username}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 disabled:cursor-not-allowed"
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

      {/* Create / Edit User Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingUser ? `Edit User (@${editingUser.username})` : 'Create New User'}
              </h3>
              <button
                type="button"
                aria-label="Close user modal"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="u-name" className="block text-xs font-semibold text-slate-600 mb-1">
                  Full Name *
                </label>
                <input
                  id="u-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="u-username" className="block text-xs font-semibold text-slate-600 mb-1">
                  Username *
                </label>
                <input
                  id="u-username"
                  disabled={editingUser?.isPrimaryAdmin}
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="u-email" className="block text-xs font-semibold text-slate-600 mb-1">
                  Email *
                </label>
                <input
                  id="u-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="u-role" className="block text-xs font-semibold text-slate-600 mb-1">
                  Role
                </label>
                <select
                  id="u-role"
                  disabled={editingUser?.isPrimaryAdmin}
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label htmlFor="u-status" className="block text-xs font-semibold text-slate-600 mb-1">
                  Status
                </label>
                <select
                  id="u-status"
                  disabled={editingUser?.isPrimaryAdmin}
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
                >
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
              <div>
                <label htmlFor="u-goal" className="block text-xs font-semibold text-slate-600 mb-1">
                  Weekly Goal
                </label>
                <input
                  id="u-goal"
                  type="number"
                  min={1}
                  max={100}
                  value={form.weeklyGoal}
                  onChange={(e) => setForm({ ...form, weeklyGoal: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="u-password" className="block text-xs font-semibold text-slate-600 mb-1">
                  {editingUser ? 'Reset Password (Optional)' : 'Password *'}
                </label>
                <input
                  id="u-password"
                  type="password"
                  placeholder={editingUser ? 'Leave blank to keep' : 'Min 6 chars'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingUser ? 'Save Changes' : 'Create User'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* User Inspector Slide-Over Drawer */}
      {inspectData && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md h-full shadow-2xl border-l border-slate-200 p-6 flex flex-col overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">{inspectData.user.name}</h3>
                <p className="text-xs text-slate-500">
                  @{inspectData.user.username} · {inspectData.user.email}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close inspector drawer"
                onClick={() => setInspectData(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {inspectLoading ? (
              <p className="text-xs text-slate-400 py-8 text-center">Loading user pipeline...</p>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                    <div className="text-[11px] text-slate-500">Applications</div>
                    <div className="text-xl font-bold text-slate-900">
                      {inspectData.applications.length}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                    <div className="text-[11px] text-slate-500">Tasks</div>
                    <div className="text-xl font-bold text-slate-900">{inspectData.tasks.length}</div>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Tracked Applications
                  </h4>
                  {inspectData.applications.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4">No applications logged yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {inspectData.applications.map((app) => (
                        <div
                          key={app._id}
                          className="p-3 rounded-xl border border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {app.company}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">{app.role}</div>
                          </div>
                          <StatusBadge status={app.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete User Account"
        message={`Delete @${deleteTarget?.username} and all of their tracked job applications and tasks? This action cannot be undone.`}
        confirmLabel="Delete User"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
