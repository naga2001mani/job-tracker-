export const APPLICATION_STATUSES = [
  {
    key: 'bookmarked',
    label: 'Bookmarked',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
    pillActiveClass: 'bg-orange-600 text-white border-orange-600',
    dotColor: '#EA580C',
    chartColor: '#FB923C',
  },
  {
    key: 'applied',
    label: 'Applied',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    pillActiveClass: 'bg-blue-600 text-white border-blue-600',
    dotColor: '#2563EB',
    chartColor: '#3B82F6',
  },
  {
    key: 'in-process',
    label: 'In Process',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    pillActiveClass: 'bg-amber-600 text-white border-amber-600',
    dotColor: '#D97706',
    chartColor: '#F59E0B',
  },
  {
    key: 'interview',
    label: 'Interview',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    pillActiveClass: 'bg-violet-600 text-white border-violet-600',
    dotColor: '#7C3AED',
    chartColor: '#8B5CF6',
  },
  {
    key: 'negotiating',
    label: 'Negotiating',
    badgeClass: 'bg-lime-50 text-lime-700 border-lime-200',
    pillActiveClass: 'bg-lime-600 text-white border-lime-600',
    dotColor: '#65A30D',
    chartColor: '#84CC16',
  },
  {
    key: 'offer',
    label: 'Offer',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    pillActiveClass: 'bg-emerald-600 text-white border-emerald-600',
    dotColor: '#059669',
    chartColor: '#10B981',
  },
  {
    key: 'rejected',
    label: 'Rejected',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    pillActiveClass: 'bg-rose-600 text-white border-rose-600',
    dotColor: '#DC2626',
    chartColor: '#EF4444',
  },
  {
    key: 'withdrawing',
    label: 'Withdrawing',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    pillActiveClass: 'bg-slate-700 text-white border-slate-700',
    dotColor: '#475569',
    chartColor: '#64748B',
  },
];

export const STATUS_MAP = Object.fromEntries(
  APPLICATION_STATUSES.map((s) => [s.key, s])
);

export const INTEREST_OPTIONS = [
  {
    key: 'considering',
    label: 'Considering',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    key: 'not-considering',
    label: 'Not Considering Anymore',
    badgeClass: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
  },
];

export const PRIORITY_MAP = {
  high: { label: 'High', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' },
  medium: { label: 'Medium', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  low: { label: 'Low', badgeClass: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export function getStatusMeta(status) {
  return STATUS_MAP[status] || STATUS_MAP.applied;
}
