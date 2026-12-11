import { Plus } from 'lucide-react';
import { APPLICATION_STATUSES } from '../../constants/statuses';

const BOARD_COLUMNS = ['bookmarked', 'applied', 'in-process', 'interview', 'offer', 'rejected'];

export default function ApplicationBoard({
  applications,
  onEdit,
  onStatusMove,
  onAddWithStatus,
}) {
  const columns = APPLICATION_STATUSES.filter((s) => BOARD_COLUMNS.includes(s.key));

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-3.5">
      {columns.map((col) => {
        const items = applications.filter((a) => a.status === col.key);
        return (
          <div
            key={col.key}
            className="bg-slate-900 rounded-2xl p-3.5 text-white flex flex-col min-h-[260px]"
          >
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
              <div>
                <div className="text-xs font-bold tracking-wide">{col.label}</div>
                <div className="text-[11px] text-slate-400">{items.length} jobs</div>
              </div>
              <button
                type="button"
                aria-label={`Add job to ${col.label}`}
                onClick={() => onAddWithStatus(col.key)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5 flex-1">
              {items.length === 0 ? (
                <div className="text-[11px] text-slate-500 text-center py-8 border border-dashed border-slate-800 rounded-xl">
                  Empty stage
                </div>
              ) : (
                items.map((app) => (
                  <div
                    key={app._id}
                    className="bg-slate-800/90 hover:bg-slate-800 rounded-xl p-3 border border-slate-700/70 transition-colors"
                    style={{ borderLeft: `4px solid ${app.colorTag || col.dotColor}` }}
                  >
                    <button
                      type="button"
                      onClick={() => onEdit(app)}
                      className="w-full text-left"
                    >
                      <div className="text-xs font-bold text-white truncate">{app.role}</div>
                      <div className="text-[11px] text-slate-300 truncate mt-0.5">{app.company}</div>
                      {app.salary && (
                        <div className="text-[11px] text-emerald-300 mt-1 font-medium">{app.salary}</div>
                      )}
                    </button>

                    <div className="mt-2.5 pt-2 border-t border-slate-700/60">
                      <select
                        aria-label={`Change stage for ${app.company}`}
                        value={app.status}
                        onChange={(e) => onStatusMove(app, e.target.value)}
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-[11px] text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                      >
                        {APPLICATION_STATUSES.map((s) => (
                          <option key={s.key} value={s.key}>
                            Move: {s.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
