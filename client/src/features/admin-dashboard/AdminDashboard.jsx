import { useState, useEffect } from 'react';
import { Users, UserCheck, Briefcase, Trophy, TrendingUp, Building2, Tag } from 'lucide-react';
import { adminAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { STATUS_MAP } from '../../constants/statuses';
import { StatCard } from '../../components/ui/Primitives';
import { AreaTrendChart, DonutChart } from '../../components/charts/Charts';
import AdminUsers from './AdminUsers';
import AdminApplications from './AdminApplications';
import AdminAuditLog from './AdminAuditLog';

export default function AdminDashboard({ activeTab, onTabChange }) {
  const { showToast } = useToast();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (activeTab !== 'admin-overview') return undefined;
    let active = true;
    adminAPI
      .overview()
      .then((res) => {
        if (active) setOverview(res.data);
      })
      .catch((err) => {
        if (active) showToast(err.response?.data?.error || 'Failed to load admin overview', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab, showToast]);

  if (activeTab === 'admin-users') return <AdminUsers />;
  if (activeTab === 'admin-applications') return <AdminApplications />;
  if (activeTab === 'admin-audit') return <AdminAuditLog />;

  if (loading || !overview) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
        Loading platform overview...
      </div>
    );
  }

  const { kpis, statusCounts, dailySeries, topCompanies, topSkills, recentLogs } = overview;

  const donutSegments = [
    { label: 'Applied', value: statusCounts.applied || 0, color: STATUS_MAP.applied.chartColor },
    { label: 'In Process', value: statusCounts['in-process'] || 0, color: STATUS_MAP['in-process'].chartColor },
    { label: 'Interview', value: statusCounts.interview || 0, color: STATUS_MAP.interview.chartColor },
    { label: 'Offer', value: statusCounts.offer || 0, color: STATUS_MAP.offer.chartColor },
    { label: 'Rejected', value: statusCounts.rejected || 0, color: STATUS_MAP.rejected.chartColor },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Platform Admin Overview</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitor system-wide user growth, application pipelines, and conversion metrics
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onTabChange('admin-users')}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            Manage Users
          </button>
          <button
            type="button"
            onClick={() => onTabChange('admin-applications')}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white"
          >
            Manage Applications
          </button>
        </div>
      </div>

      {/* Platform KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
        <StatCard
          icon={Users}
          label="Total Accounts"
          value={kpis.totalUsers}
          iconBgClass="bg-slate-100 text-slate-700"
        />
        <StatCard
          icon={UserCheck}
          label="Active Users"
          value={kpis.activeUsers}
          valueColorClass="text-emerald-700"
          iconBgClass="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          icon={Briefcase}
          label="Tracked Applications"
          value={kpis.totalApplications}
          valueColorClass="text-indigo-700"
          iconBgClass="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          icon={TrendingUp}
          label="Interview+ Rate"
          value={`${kpis.interviewRate}%`}
          valueColorClass="text-violet-700"
          iconBgClass="bg-violet-50 text-violet-600"
        />
        <StatCard
          icon={Trophy}
          label="Offers Secured"
          value={kpis.offersSecured}
          valueColorClass="text-amber-700"
          iconBgClass="bg-amber-50 text-amber-600"
        />
      </div>

      {/* Charts inspired by Screen 4 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
          <h2 className="text-sm font-bold text-slate-900 mb-4">Global Application Status Distribution</h2>
          <DonutChart
            segments={donutSegments}
            centerLabel="Total Apps"
            centerValue={kpis.totalApplications}
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
          <div className="mb-3">
            <h2 className="text-sm font-bold text-slate-900">14-Day Platform Growth</h2>
            <p className="text-xs text-slate-500">Applications (solid indigo) vs New Signups (dashed green)</p>
          </div>
          <AreaTrendChart
            data={dailySeries}
            primaryKey="applications"
            primaryLabel="Applications"
            secondaryKey="users"
            secondaryLabel="New Users"
          />
        </div>
      </div>

      {/* Leaderboards + Recent Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
          <div className="flex items-center gap-2 mb-3">
            <Building2 className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">Top Target Companies</h3>
          </div>
          {topCompanies.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">No company data yet.</p>
          ) : (
            <ul className="space-y-2">
              {topCompanies.map((c) => (
                <li
                  key={c.name}
                  className="flex items-center justify-between text-xs bg-slate-50 rounded-xl px-3 py-2 border border-slate-100"
                >
                  <span className="font-semibold text-slate-800">{c.name}</span>
                  <span className="font-bold text-indigo-600">{c.count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
          <div className="flex items-center gap-2 mb-3">
            <Tag className="w-4 h-4 text-violet-600" />
            <h3 className="text-sm font-bold text-slate-900">Top Tracked Skills</h3>
          </div>
          {topSkills.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">No skill tags logged yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {topSkills.map((s) => (
                <span
                  key={s.name}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-xs font-semibold text-slate-700"
                >
                  <span>{s.name}</span>
                  <span className="text-indigo-600">{s.count}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900">Recent Audit Activity</h3>
            <button
              type="button"
              onClick={() => onTabChange('admin-audit')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all
            </button>
          </div>
          {recentLogs.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">No audit events recorded yet.</p>
          ) : (
            <ul className="space-y-2.5 max-h-52 overflow-y-auto">
              {recentLogs.slice(0, 6).map((log) => (
                <li key={log._id} className="text-xs border-l-2 border-indigo-200 pl-2.5">
                  <div className="font-semibold text-slate-800">{log.summary}</div>
                  <div className="text-[10px] text-slate-400">
                    @{log.actorUsername} ·{' '}
                    {new Date(log.createdAt).toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
