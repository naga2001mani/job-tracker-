import { Star, AlertTriangle, X } from 'lucide-react';
import { getStatusMeta, INTEREST_OPTIONS } from '../../constants/statuses';

export function StatusBadge({ status }) {
  const meta = getStatusMeta(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${meta.badgeClass}`}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.dotColor }} />
      {meta.label}
    </span>
  );
}

export function InterestBadge({ interest }) {
  const opt = INTEREST_OPTIONS.find((o) => o.key === interest) || INTEREST_OPTIONS[0];
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${opt.badgeClass}`}
    >
      {opt.label}
    </span>
  );
}

export function StarRating({ value = 4, onChange, readonly = false }) {
  return (
    <div className="inline-flex items-center gap-0.5" role={readonly ? undefined : 'group'} aria-label="Excitement level">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        return (
          <button
            key={star}
            type="button"
            disabled={readonly}
            onClick={() => !readonly && onChange?.(star)}
            aria-label={`Rate ${star} out of 5 stars`}
            className={`${readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110 transition-transform'}`}
          >
            <Star
              className={`w-4 h-4 ${filled ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
            />
          </button>
        );
      })}
    </div>
  );
}

export function StatCard({
  icon: Icon,
  label,
  value,
  valueColorClass = 'text-slate-900',
  iconBgClass = 'bg-slate-100 text-slate-700',
  delta,
  active = false,
  onClick,
}) {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-left bg-white rounded-2xl border p-4 transition-all ${
        onClick ? 'cursor-pointer hover:shadow-md hover:-translate-y-0.5' : ''
      } ${active ? 'border-indigo-500 ring-2 ring-indigo-100 shadow-sm' : 'border-slate-200/80 shadow-xs'}`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${iconBgClass}`}>
          {Icon && <Icon className="w-4 h-4" />}
        </div>
        {delta !== undefined && delta !== null && (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600">
            {delta}
          </span>
        )}
      </div>
      <div className={`text-2xl font-bold tracking-tight ${valueColorClass}`}>{value}</div>
      <div className="text-xs font-medium text-slate-500 mt-0.5">{label}</div>
    </Wrapper>
  );
}

export function ConfirmModal({ open, title, message, confirmLabel = 'Delete', onConfirm, onCancel, loading }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">{title}</h3>
              <button
                type="button"
                aria-label="Close confirmation dialog"
                onClick={onCancel}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 mt-1.5">{message}</p>
          </div>
        </div>
        <div className="flex justify-end gap-2.5 mt-6">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-medium hover:bg-rose-700 disabled:opacity-60"
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function LoadingSkeleton({ rows = 3 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <div className="flex justify-between">
            <div className="h-5 bg-slate-200 rounded w-1/2" />
            <div className="h-5 bg-slate-200 rounded-full w-16" />
          </div>
          <div className="h-4 bg-slate-100 rounded w-1/3" />
          <div className="h-10 bg-slate-100 rounded w-full" />
          <div className="flex gap-2">
            <div className="h-6 bg-slate-100 rounded w-14" />
            <div className="h-6 bg-slate-100 rounded w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}
