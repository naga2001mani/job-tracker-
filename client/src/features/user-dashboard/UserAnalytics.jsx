import { Calendar, TrendingUp, Award, Target } from 'lucide-react';
import { AreaTrendChart, DonutChart } from '../../components/charts/Charts';
import { StatCard, StatusBadge } from '../../components/ui/Primitives';
import { STATUS_MAP } from '../../constants/statuses';

export default function UserAnalytics({ analytics }) {
  if (!analytics) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Loading analytics...
      </div>
    );
  }

  const { statusCounts, weeklyProgress, responseRate, dailySeries, upcomingInterviews } = analytics;

  const donutSegments = [
    { label: 'Applied', value: statusCounts.applied || 0, color: STATUS_MAP.applied.chartColor },
    { label: 'In Process', value: statusCounts['in-process'] || 0, color: STATUS_MAP['in-process'].chartColor },
    { label: 'Interview', value: statusCounts.interview || 0, color: STATUS_MAP.interview.chartColor },
    { label: 'Offer', value: statusCounts.offer || 0, color: STATUS_MAP.offer.chartColor },
    { label: 'Rejected', value: statusCounts.rejected || 0, color: STATUS_MAP.rejected.chartColor },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Application Analytics</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Pipeline conversion metrics, application velocity, and upcoming interview deadlines
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Target}
          label="Total Applications"
          value={statusCounts.total || 0}
          iconBgClass="bg-slate-100 text-slate-700"
        />
        <StatCard
          icon={TrendingUp}
          label="Response / Progression Rate"
          value={`${responseRate || 0}%`}
          valueColorClass="text-indigo-700"
          iconBgClass="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          icon={Award}
          label="Offers Secured"
          value={statusCounts.offer || 0}
          valueColorClass="text-emerald-700"
          iconBgClass="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          icon={Calendar}
          label="Weekly Goal Progress"
          value={`${weeklyProgress?.current || 0} / ${weeklyProgress?.goal || 5}`}
          valueColorClass="text-violet-700"
          iconBgClass="bg-violet-50 text-violet-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
          <h2 className="text-sm font-bold text-slate-900 mb-4">Status Breakdown</h2>
          <DonutChart
            segments={donutSegments}
            centerLabel="Applications"
            centerValue={statusCounts.total || 0}
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
          <h2 className="text-sm font-bold text-slate-900 mb-4">Upcoming Interviews & Deadlines</h2>
          {upcomingInterviews.length === 0 ? (
            <p className="text-xs text-slate-400 py-10 text-center">
              No upcoming interviews scheduled. Add an interview date on any application to track it here.
            </p>
          ) : (
            <div className="space-y-3">
              {upcomingInterviews.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{item.company}</div>
                    <div className="text-xs text-slate-500">{item.role}</div>
                  </div>
                  <div className="text-right space-y-1">
                    <StatusBadge status={item.status} />
                    <div className="text-[11px] font-medium text-violet-700">
                      {new Date(item.interviewDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">14-Day Application Velocity</h2>
            <p className="text-xs text-slate-500">Daily count of applications added over the last 2 weeks</p>
          </div>
        </div>
        <AreaTrendChart data={dailySeries} primaryKey="count" primaryLabel="Applications" />
      </div>
    </div>
  );
}
