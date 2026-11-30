import { LineChart, Line, ResponsiveContainer } from 'recharts';
import { fmt, fmtShort } from '../lib/data';

export const Card = ({ title, badge, right, children, className = '', pad = true }) => (
  <section className={`bg-white border border-line rounded-card ${pad ? 'p-6' : ''} ${className}`}>
    {(title || right) && (
      <header className={`flex items-start justify-between gap-4 ${pad ? 'mb-4' : 'p-6 pb-4'}`}>
        <div className="flex items-center gap-2 flex-wrap">
          {title && <h2 className="text-[15px] font-semibold text-ink">{title}</h2>}
          {badge}
        </div>
        {right}
      </header>
    )}
    {children}
  </section>
);

export const Badge = ({ kind }) =>
  kind === 'sim' ? (
    <span className="inline-flex items-center rounded-full border border-dashed border-gray-400 px-2 py-0.5 text-[11px] font-medium text-mute">Simulated</span>
  ) : kind === 'mixed' ? (
    <span className="inline-flex items-center rounded-full border border-gray-300 px-2 py-0.5 text-[11px] font-medium text-mute">Real + simulated</span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-[#E7F3F4] px-2 py-0.5 text-[11px] font-medium text-[#0B5F66]">Real data</span>
  );

export const Delta = ({ v, label }) => {
  if (v == null || !Number.isFinite(v)) return <span className="text-xs text-mute">No comparison</span>;
  const pos = v >= 0;
  return (
    <span className="text-xs text-mute">
      <span className={`font-medium tnum ${pos ? 'text-up' : 'text-down'}`}>{pos ? '▲' : '▼'} {Math.abs(v * 100).toFixed(1)}%</span> {label}
    </span>
  );
};

export const Sparkline = ({ data, color, dashed }) => (
  <div className="h-10 w-full" aria-hidden>
    <ResponsiveContainer>
      <LineChart data={data.map((v, i) => ({ i, v }))} margin={{ top: 4, right: 2, bottom: 4, left: 2 }}>
        <Line dataKey="v" stroke={color} strokeWidth={1.5} dot={false} isAnimationActive={false} strokeDasharray={dashed ? '4 3' : undefined} />
      </LineChart>
    </ResponsiveContainer>
  </div>
);

export const KPI = ({ label, value, unit, delta, deltaLabel, spark, color, badge, dashed, sub }) => (
  <div className="bg-white border border-line rounded-card p-5 flex flex-col gap-1 min-w-0">
    <div className="flex items-center justify-between gap-2">
      <span className="text-[13px] font-medium text-mute">{label}</span>
      {badge}
    </div>
    <div className="text-[28px] leading-9 font-semibold text-ink tnum truncate">
      {value}
      {unit && <span className="text-base font-medium text-mute ml-1">{unit}</span>}
    </div>
    {sub ? <span className="text-xs text-mute">{sub}</span> : <Delta v={delta} label={deltaLabel} />}
    {spark && <Sparkline data={spark} color={color} dashed={dashed} />}
  </div>
);

export const Skeleton = ({ className = '' }) => <div className={`animate-pulse rounded-card bg-gray-200/70 ${className}`} />;
export const PageSkeleton = () => (
  <div className="space-y-6" aria-busy="true" aria-label="Loading">
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-36" />)}</div>
    <Skeleton className="h-96" />
  </div>
);

export const Empty = ({ children }) => <p className="text-sm text-mute py-6 text-center">{children}</p>;

export const Tip = ({ active, payload, label, labelFmt = fmtShort, valueFmt }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-line rounded-lg shadow-sm px-3 py-2 text-xs">
      <div className="font-medium text-ink mb-1">{labelFmt ? labelFmt(label) : label}</div>
      {payload.filter((p) => p.value != null && p.dataKey !== 'band').map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2 text-mute">
          <span className="inline-block w-2 h-2 rounded-full" style={{ background: p.color || p.stroke }} />
          <span>{p.name}</span>
          <span className="ml-auto pl-3 font-medium text-ink tnum">{valueFmt ? valueFmt(p.value, p) : fmt(p.value, Number.isInteger(p.value) ? 0 : 1)}</span>
        </div>
      ))}
    </div>
  );
};

export const LegendTop = ({ items }) => (
  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-mute mb-3">
    {items.map((it) => (
      <li key={it.label} className="flex items-center gap-1.5">
        <svg width="18" height="8" aria-hidden><line x1="0" y1="4" x2="18" y2="4" stroke={it.color} strokeWidth={it.area ? 8 : 2} strokeDasharray={it.dashed ? '4 3' : undefined} /></svg>
        {it.label}
      </li>
    ))}
  </ul>
);

export const axisProps = { tick: { fontSize: 11, fill: '#6B7280' }, axisLine: { stroke: '#E5E7EB' }, tickLine: false };

export const Select = ({ value, onChange, options, label, className = '' }) => (
  <label className={`flex items-center gap-2 text-sm text-mute ${className}`}>
    {label && <span className="whitespace-nowrap">{label}</span>}
    <select value={value} onChange={(e) => onChange(e.target.value)} className="h-9 rounded-lg border border-line bg-white px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-men/40">
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </label>
);

export const Table = ({ children }) => <div className="overflow-x-auto"><table className="w-full text-sm">{children}</table></div>;
export const Th = ({ children, right }) => <th className={`py-2 px-3 text-xs font-medium text-mute border-b border-line whitespace-nowrap ${right ? 'text-right' : 'text-left'}`}>{children}</th>;
export const Td = ({ children, right, className = '' }) => <td className={`py-2.5 px-3 border-b border-line/70 ${right ? 'text-right tnum' : ''} ${className}`}>{children}</td>;
