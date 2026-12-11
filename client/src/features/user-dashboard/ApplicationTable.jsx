import { Pencil, Trash2, ExternalLink } from 'lucide-react';
import { StatusBadge, InterestBadge, StarRating } from '../../components/ui/Primitives';

export default function ApplicationTable({
  applications,
  onEdit,
  onDelete,
  onQuickRate,
}) {
  if (applications.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
        <p className="text-sm font-medium text-slate-500">No applications match your current filters.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3">Company</th>
              <th className="px-4 py-3">Position</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Interest</th>
              <th className="px-4 py-3">Excitement Level</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {applications.map((app) => (
              <tr key={app._id} className="hover:bg-slate-50/70 transition-colors">
                <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <span>{app.company}</span>
                    {app.jobLink && (
                      <a
                        href={app.jobLink}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open link for ${app.company}`}
                        className="text-slate-400 hover:text-indigo-600"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3.5 text-slate-700">{app.role}</td>
                <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap">
                  {app.location || 'Remote'}
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap">
                  <StatusBadge status={app.status} />
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap">
                  <InterestBadge interest={app.interest} />
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap">
                  <StarRating
                    value={app.excitementLevel || 4}
                    onChange={(rating) => onQuickRate(app, rating)}
                  />
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEdit(app)}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                      aria-label={`Edit ${app.company}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(app)}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Delete ${app.company}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
