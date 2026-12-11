import { Calendar, Video, Pencil, Trash2, ExternalLink, MapPin } from 'lucide-react';
import { StatusBadge } from '../../components/ui/Primitives';

export default function ApplicationGrid({ applications, onEdit, onDelete }) {
  if (applications.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
        <p className="text-sm font-medium text-slate-500">No applications match your current filters.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {applications.map((app) => {
        const tags = Array.isArray(app.tags) ? app.tags : [];
        const visibleTags = tags.slice(0, 4);
        const extraCount = tags.length - visibleTags.length;

        return (
          <div
            key={app._id}
            className="bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 truncate">{app.company}</h3>
                  <p className="text-xs font-medium text-slate-500 truncate mt-0.5">{app.role}</p>
                </div>
                <StatusBadge status={app.status} />
              </div>

              <div className="space-y-1.5 text-xs text-slate-500 mb-3">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    Applied{' '}
                    {new Date(app.dateApplied || app.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                {app.interviewDate && (
                  <div className="flex items-center gap-1.5 text-violet-700 font-medium">
                    <Video className="w-3.5 h-3.5" />
                    <span>
                      Interview{' '}
                      {new Date(app.interviewDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                )}

                {(app.location || app.salary) && (
                  <div className="flex items-center gap-2 text-slate-600">
                    {app.location && (
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {app.location}
                      </span>
                    )}
                    {app.salary && <span className="font-semibold text-slate-700">{app.salary}</span>}
                  </div>
                )}
              </div>

              {app.notes && (
                <p className="text-xs italic text-slate-600 line-clamp-2 mb-3">{app.notes}</p>
              )}

              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {visibleTags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium"
                    >
                      {tag}
                    </span>
                  ))}
                  {extraCount > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[11px] font-semibold">
                      +{extraCount}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onEdit(app)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              {app.jobLink && (
                <a
                  href={app.jobLink}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open job link for ${app.company}`}
                  className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50/40"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <button
                type="button"
                aria-label={`Delete ${app.company}`}
                onClick={() => onDelete(app)}
                className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
