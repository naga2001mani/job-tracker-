import { useState } from 'react';

/**
 * Lightweight responsive SVG area/line chart supporting up to two series.
 */
export function AreaTrendChart({
  data = [],
  primaryKey = 'count',
  primaryLabel = 'Applications',
  secondaryKey = null,
  secondaryLabel = 'Signups',
  height = 210,
}) {
  const [hoverIndex, setHoverIndex] = useState(null);
  const width = 640;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  if (!data.length) {
    return (
      <div className="flex items-center justify-center text-sm text-slate-400" style={{ height }}>
        No timeline data available yet.
      </div>
    );
  }

  const maxVal = Math.max(
    4,
    ...data.map((d) => Math.max(Number(d[primaryKey] || 0), secondaryKey ? Number(d[secondaryKey] || 0) : 0))
  );

  const getCoords = (key) =>
    data.map((d, idx) => {
      const x = padL + (data.length === 1 ? plotW / 2 : (idx / (data.length - 1)) * plotW);
      const val = Number(d[key] || 0);
      const y = padT + plotH - (val / maxVal) * plotH;
      return { x, y, val, label: d.label };
    });

  const buildSmoothPath = (pts) => {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i += 1) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  const primaryPts = getCoords(primaryKey);
  const secondaryPts = secondaryKey ? getCoords(secondaryKey) : [];
  const linePath = buildSmoothPath(primaryPts);
  const areaPath = `${linePath} L ${primaryPts[primaryPts.length - 1].x} ${padT + plotH} L ${primaryPts[0].x} ${padT + plotH} Z`;
  const secondaryPath = secondaryKey ? buildSmoothPath(secondaryPts) : '';

  const yTicks = [0, Math.round(maxVal / 2), maxVal];
  const activePoint = hoverIndex !== null ? primaryPts[hoverIndex] : null;
  const activeSecondary = hoverIndex !== null && secondaryKey ? secondaryPts[hoverIndex] : null;

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full overflow-visible" role="img" aria-label={primaryLabel}>
        <defs>
          <linearGradient id="areaIndigoGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366F1" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#6366F1" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => {
          const y = padT + plotH - (tick / maxVal) * plotH;
          return (
            <g key={tick}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
              <text x={padL - 8} y={y + 4} textAnchor="end" className="fill-slate-400 text-[11px]">
                {tick}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#areaIndigoGrad)" />
        <path d={linePath} fill="none" stroke="#4F46E5" strokeWidth="2.5" strokeLinecap="round" />

        {secondaryKey && (
          <path d={secondaryPath} fill="none" stroke="#10B981" strokeWidth="2" strokeDasharray="4 4" />
        )}

        {primaryPts.map((pt, idx) => (
          <g key={pt.label + idx}>
            {(idx === 0 || idx === primaryPts.length - 1 || idx % 3 === 0) && (
              <text x={pt.x} y={height - 6} textAnchor="middle" className="fill-slate-400 text-[10px]">
                {pt.label}
              </text>
            )}
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoverIndex === idx ? 5 : 3}
              className="fill-indigo-600 stroke-white"
              strokeWidth="1.5"
            />
            <rect
              x={pt.x - plotW / (data.length * 2)}
              y={padT}
              width={plotW / data.length}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIndex(idx)}
              onMouseLeave={() => setHoverIndex(null)}
            />
          </g>
        ))}

        {activePoint && (
          <line
            x1={activePoint.x}
            y1={padT}
            x2={activePoint.x}
            y2={padT + plotH}
            stroke="#94A3B8"
            strokeDasharray="2 2"
          />
        )}
      </svg>

      {activePoint && (
        <div className="mt-1 flex items-center justify-between text-xs bg-slate-900 text-white px-3 py-1.5 rounded-lg">
          <span className="font-medium">{activePoint.label}</span>
          <div className="flex items-center gap-3">
            <span>
              {primaryLabel}: <strong>{activePoint.val}</strong>
            </span>
            {activeSecondary && (
              <span>
                {secondaryLabel}: <strong>{activeSecondary.val}</strong>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Lightweight responsive SVG Donut Chart with breakdown legend.
 */
export function DonutChart({ segments = [], centerLabel = 'Total', centerValue = 0 }) {
  const size = 148;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((acc, s) => acc + s.value, 0);

  let cumulative = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#F1F5F9"
            strokeWidth={strokeWidth}
          />
          {total > 0 &&
            segments
              .filter((s) => s.value > 0)
              .map((seg) => {
                const fraction = seg.value / total;
                const dash = fraction * circumference;
                const offset = -cumulative * circumference;
                cumulative += fraction;
                return (
                  <circle
                    key={seg.label}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={strokeWidth}
                    strokeDasharray={`${dash} ${circumference}`}
                    strokeDashoffset={offset}
                    strokeLinecap="butt"
                  />
                );
              })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold text-slate-900">{centerValue}</span>
          <span className="text-[11px] font-medium text-slate-500">{centerLabel}</span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div
              key={seg.label}
              className="flex items-center justify-between text-xs bg-slate-50/90 border border-slate-100 rounded-xl px-3 py-2"
            >
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                <span className="font-medium text-slate-700">{seg.label}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-900">{seg.value}</span>
                <span className="text-slate-400 w-9 text-right">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
