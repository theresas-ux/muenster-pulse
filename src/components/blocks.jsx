import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LineChart, Line, ResponsiveContainer, YAxis } from 'recharts';
import { Info, ArrowUpRight, ArrowDownRight, Sun, CloudRain, CloudDrizzle, Cloud, Snowflake, Inbox, Lightbulb } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, Badge, SourceBadge, Tip, Skeleton, cn } from './ui';
import { fmt, fmtK, fmtDate } from '../lib/data';

// --- count-up number -------------------------------------------------------
export function CountUp({ value, format = (v) => fmt(v), duration = 600 }) {
  const [v, setV] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (value == null || !Number.isFinite(value)) return;
    const start = performance.now(), a = from.current;
    let raf;
    const step = (t) => {
      const p = Math.min(1, (t - start) / duration), e = 1 - (1 - p) ** 3;
      setV(a + (value - a) * e);
      if (p < 1) raf = requestAnimationFrame(step); else from.current = value;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{value == null || !Number.isFinite(value) ? '–' : format(v)}</>;
}

// --- change pill -----------------------------------------------------------
export const DeltaPill = ({ v, label, invert }) => {
  if (v == null || !Number.isFinite(v)) return <span className="text-xs text-mute">No comparison available</span>;
  const good = invert ? v < 0 : v >= 0;
  return (
    <span className="text-sm text-mute">
      <span className={cn('tnum', good ? 'text-up' : 'text-down')}>{v >= 0 ? '+' : '−'}{Math.abs(v * 100).toFixed(1)}%</span> {label}
    </span>
  );
};

// --- sparkline --------------------------------------------------------------
export const Spark = ({ data, color, dashed, height = 36 }) => (
  <div style={{ height }} className="w-full" aria-hidden>
    <ResponsiveContainer>
      <LineChart data={data.map((v, i) => ({ i, v }))} margin={{ top: 3, right: 2, bottom: 3, left: 2 }}>
        <YAxis hide domain={['dataMin', 'dataMax']} />
        <Line dataKey="v" stroke={color} strokeWidth={1.5} dot={false} isAnimationActive={false} strokeDasharray={dashed ? '4 3' : undefined} />
      </LineChart>
    </ResponsiveContainer>
  </div>
);

// --- KPI card ----------------------------------------------------------------
export function KpiCard({ label, info, value, format, unit, delta, deltaLabel, spark, color, dashed, source, sub, to, invert }) {
  const nav = useNavigate();
  return (
    <motion.div
      role={to ? 'link' : undefined} tabIndex={to ? 0 : undefined}
      onClick={() => to && nav(to)} onKeyDown={(e) => to && e.key === 'Enter' && nav(to)}
      className={cn('group border-t border-line pt-4 pb-2 transition-colors', to && 'cursor-pointer hover:border-ink')}>
      <div className="flex items-start justify-between gap-2">
        {info ? (
          <Tip content={info}><span tabIndex={0} className="cursor-help text-sm text-mute underline decoration-dotted decoration-mute/50 underline-offset-4">{label}</span></Tip>
        ) : <span className="text-sm text-mute">{label}</span>}
        {source && <SourceBadge kind={source} />}
      </div>
      <div className="display mt-4 truncate text-[52px] text-ink tnum">
        <CountUp value={value} format={format} />
        {unit && <span className="ml-1 text-xl tracking-tight text-mute">{unit}</span>}
      </div>
      <div className="mt-3 min-h-[22px]">{sub ? <span className="text-xs text-mute">{sub}</span> : <DeltaPill v={delta} label={deltaLabel} invert={invert} />}</div>
      {spark && <div className="mt-3"><Spark data={spark} color={color} dashed={dashed} /></div>}
    </motion.div>
  );
}

// --- chart tooltip card ------------------------------------------------------------
export const TooltipCard = ({ title, rows = [], children }) => (
  <div className="min-w-[180px] max-w-[260px] rounded-md border border-line bg-card px-3 py-2.5 text-xs text-ink shadow-tip">
    {title && <div className="mb-1.5 font-medium">{title}</div>}
    {rows.map((r) => (
      <div key={r.label} className="flex items-center gap-2 py-0.5 text-mute">
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.color, opacity: r.color ? 1 : 0 }} />
        <span className="truncate">{r.label}</span>
        <span className="ml-auto pl-3 font-medium text-ink tnum">{r.value}</span>
      </div>
    ))}
    {children}
  </div>
);
// generic recharts content renderer
export const ChartTip = ({ active, payload, label, labelFmt = (l) => fmtDate(l, { weekday: 'short', day: 'numeric', month: 'short' }), valueFmt = fmtK }) => {
  if (!active || !payload?.length) return null;
  return <TooltipCard title={labelFmt(label)} rows={payload.filter((p) => p.value != null && !String(p.dataKey).startsWith('_')).map((p) => ({ label: p.name, color: p.color || p.stroke || p.fill, value: valueFmt(p.value, p) }))} />;
};

export const WeatherIcon = ({ kind, size = 14, className }) => {
  const I = { sun: Sun, rain: CloudRain, showers: CloudDrizzle, snow: Snowflake, cloud: Cloud }[kind] || Cloud;
  return <I size={size} className={className} aria-label={kind} />;
};

// --- section card with title, badge, optional right slot ---------------------
export const Panel = ({ title, source, right, children, className, bodyClass }) => (
  <Card className={className}>
    <CardHeader>
      <div className="flex flex-wrap items-center gap-2"><CardTitle>{title}</CardTitle>{source && <SourceBadge kind={source} />}</div>
      {right}
    </CardHeader>
    <CardContent className={bodyClass}>{children}</CardContent>
  </Card>
);

export const EmptyState = ({ icon: I = Inbox, children }) => (
  <div className="py-8 text-sm text-mute">
    <p>{children}</p>
  </div>
);

export const WhatThisMeans = ({ children }) => (
  <div className="border-t border-ink pt-4 pb-2">
    <div className="mb-2 text-sm text-mute">++ What this means</div>
    <p className="max-w-4xl text-[22px] leading-snug tracking-[-0.02em] text-ink">{children}</p>
  </div>
);

export const LegendRow = ({ items }) => (
  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-mute">
    {items.map((it) => (
      <li key={it.label} className="flex items-center gap-1.5">
        <svg width="16" height="8" aria-hidden><line x1="0" y1="4" x2="16" y2="4" stroke={it.color} strokeWidth={it.area ? 8 : 2} strokeDasharray={it.dashed ? '4 3' : undefined} /></svg>
        {it.label}
      </li>
    ))}
  </ul>
);

// skeletons shaped like the real content
export const PageSkeleton = () => (
  <div className="space-y-6" aria-busy="true" aria-label="Loading">
    <Skeleton className="h-24 w-full" />
    <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 xl:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="border-t border-line pt-4 space-y-3">
          <Skeleton className="h-4 w-24" /><Skeleton className="h-8 w-32" /><Skeleton className="h-4 w-28" /><Skeleton className="h-9 w-full" />
        </div>
      ))}
    </div>
    <div className="border-t border-line pt-4 space-y-4"><Skeleton className="h-4 w-48" /><Skeleton className="h-72 w-full" /></div>
  </div>
);

export const axisProps = { tick: { fontSize: 11, fill: 'var(--axis)' }, axisLine: { stroke: 'var(--grid)' }, tickLine: false };

// --- sortable table ---------------------------------------------------------------
// columns: [{ key, label, right, sort: (row) => value, render: (row) => node }]
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
export function SortTable({ columns, rows, rowKey, onRowClick, initial }) {
  const [s, setS] = useState(initial || { key: null, dir: 'desc' });
  const col = columns.find((c) => c.key === s.key);
  const sorted = col?.sort ? [...rows].sort((a, b) => {
    const x = col.sort(a), y = col.sort(b);
    const r = typeof x === 'string' ? x.localeCompare(y) : x - y;
    return s.dir === 'asc' ? r : -r;
  }) : rows;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={cn('h-10 px-3 text-xs font-medium text-mute border-b border-line whitespace-nowrap', c.right ? 'text-right' : 'text-left')}
                aria-sort={s.key === c.key ? (s.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                {c.sort ? (
                  <button type="button" className={cn('inline-flex items-center gap-1 hover:text-ink', c.right && 'flex-row-reverse')}
                    onClick={() => setS({ key: c.key, dir: s.key === c.key && s.dir === 'desc' ? 'asc' : 'desc' })}>
                    {c.label}
                    {s.key === c.key ? (s.dir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />) : <ArrowUpDown size={12} className="opacity-40" />}
                  </button>
                ) : c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={rowKey(r)} onClick={onRowClick ? () => onRowClick(r) : undefined}
              onKeyDown={onRowClick ? (e) => e.key === 'Enter' && onRowClick(r) : undefined} tabIndex={onRowClick ? 0 : undefined}
              className={cn('transition-colors hover:bg-soft', onRowClick && 'cursor-pointer')}>
              {columns.map((c) => <td key={c.key} className={cn('px-3 py-2.5 border-b border-line/70', c.right && 'text-right tnum')}>{c.render ? c.render(r) : r[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// --- key takeaway box next to a chart -------------------------------------------------
export const Takeaway = ({ children, title = 'Key takeaway' }) => (
  <aside className="self-start border-l-2 border-ink pl-5">
    <div className="mb-2 text-[13px] text-mute">{title}</div>
    <div className="space-y-3 text-[16px] leading-snug tracking-[-0.01em]">{children}</div>
  </aside>
);
// chart panel with a takeaway column (stacks below on small screens)
export const ChartWithTakeaway = ({ title, source, right, children, takeaway, className }) => (
  <Panel title={title} source={source} right={right} className={className}>
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-[1fr_300px]">
      <div className="min-w-0">{children}</div>
      <Takeaway>{takeaway}</Takeaway>
    </div>
  </Panel>
);
