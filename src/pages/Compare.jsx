import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { CalendarDays } from 'lucide-react';
import { Panel, ChartTip, LegendRow, EmptyState, WhatThisMeans, SortTable, axisProps } from '../components/blocks';
import { SourceBadge, Tabs, TabsList, TabsTrigger } from '../components/ui';
import { days, dates, weeks, byDate, aggregate, channels, events, fmt, fmtK, fmtPct, fmtDate } from '../lib/data';

const evIn = (a, b) => events.filter((e) => !(e.end < a || e.start > b));
const Sel = ({ label, value, onChange, options }) => (
  <label className="flex items-center gap-2 text-sm text-mute">{label}
    <select value={value} onChange={(e) => onChange(e.target.value)} className="h-9 rounded-lg border border-line bg-card px-3 text-sm text-ink">{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
  </label>
);

export default function Compare() {
  const [mode, setMode] = useState('day');
  const [a, setA] = useState(dates.at(-8));
  const [b, setB] = useState(dates.at(-1));
  const [wa, setWa] = useState(String(Math.max(0, weeks.length - 3)));
  const [wb, setWb] = useState(String(Math.max(0, weeks.length - 2)));
  const pick = (key) => {
    if (mode === 'day') return { label: fmtDate(key, { weekday: 'short', day: 'numeric', month: 'short' }), agg: aggregate([byDate[key]]), from: key, to: key };
    const w = weeks[+key]; return { label: w.label, agg: aggregate(w.days), from: w.start, to: w.end };
  };
  const A = pick(mode === 'day' ? a : wa), B = pick(mode === 'day' ? b : wb);
  const sum = mode === 'week' ? ' (sum)' : '';
  const rows = [
    ['Pedestrians' + sum, A.agg.pedestrians, B.agg.pedestrians, 0, 'real'],
    ['Total mentions' + sum, A.agg.mentions, B.agg.mentions, 0, 'sim'],
    ['Google search interest (Ø)', A.agg.trends, B.agg.trends, 1, 'real'],
    ['Temperature (Ø °C)', A.agg.temp, B.agg.temp, 1, 'real', true],
    ['Precipitation (mm)', A.agg.precip, B.agg.precip, 1, 'real', true],
    ['Sunshine (h)', A.agg.sun, B.agg.sun, 1, 'real', true],
    ['Positive sentiment share (%)', (A.agg.sentiment.pos / A.agg.mentions) * 100, (B.agg.sentiment.pos / B.agg.mentions) * 100, 1, 'sim', true],
  ].map(([k, x, y, dec, src, neutral]) => ({ k, x, y, dec, src, neutral, ch: x ? y / x - 1 : null }));
  const ped = B.agg.pedestrians / A.agg.pedestrians - 1;
  const dayOpts = [...days].reverse().map((d) => ({ value: d.date, label: fmtDate(d.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) }));
  const weekOpts = weeks.map((w, i) => ({ value: String(i), label: w.label }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4 rounded-card border border-line bg-card px-5 py-4">
        <Tabs value={mode} onValueChange={setMode}><TabsList><TabsTrigger value="day">Two days</TabsTrigger><TabsTrigger value="week">Two weeks</TabsTrigger></TabsList></Tabs>
        {mode === 'day' ? <><Sel label="A" value={a} onChange={setA} options={dayOpts} /><Sel label="B" value={b} onChange={setB} options={dayOpts} /></>
          : <><Sel label="A" value={wa} onChange={setWa} options={weekOpts} /><Sel label="B" value={wb} onChange={setWb} options={weekOpts} /></>}
      </div>
      <WhatThisMeans>B had {fmt(Math.abs(ped * 100))}% {ped >= 0 ? 'more' : 'fewer'} pedestrians than A. {B.agg.rainyDays !== A.agg.rainyDays ? `Rainy days: ${A.agg.rainyDays} (A) vs. ${B.agg.rainyDays} (B).` : ''}</WhatThisMeans>
      <Panel title="Key figures" bodyClass="px-3">
        <SortTable rowKey={(r) => r.k} rows={rows} columns={[
          { key: 'k', label: 'Metric', render: (r) => <span className="font-medium">{r.k}</span> },
          { key: 'x', label: `A · ${A.label}`, right: true, render: (r) => fmt(r.x, r.dec) },
          { key: 'y', label: `B · ${B.label}`, right: true, render: (r) => fmt(r.y, r.dec) },
          { key: 'ch', label: 'B vs. A', right: true, sort: (r) => r.ch ?? 0, render: (r) => <span className={r.neutral ? 'text-mute' : r.ch >= 0 ? 'text-up' : 'text-down'}>{r.neutral ? (r.y - r.x >= 0 ? '+' : '') + fmt(r.y - r.x, r.dec) : fmtPct(r.ch, 1)}</span> },
          { key: 'src', label: 'Source', render: (r) => <SourceBadge kind={r.src} /> },
        ]} />
      </Panel>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel title="Mentions by channel" source="sim" className="xl:col-span-2">
          <LegendRow items={[{ label: `A · ${A.label}`, color: '#9DB7EA', area: true }, { label: `B · ${B.label}`, color: 'var(--men)', area: true }]} />
          <div className="mt-3 h-72">
            <ResponsiveContainer>
              <BarChart data={channels.map((c) => ({ label: c.label, A: A.agg.channels[c.id], B: B.agg.channels[c.id] }))} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" {...axisProps} interval={0} tick={{ fontSize: 10, fill: 'var(--axis)' }} />
                <YAxis {...axisProps} width={44} tickFormatter={fmtK} />
                <Tooltip content={<ChartTip labelFmt={(l) => l} />} cursor={{ fill: 'rgb(var(--soft))' }} />
                <Bar dataKey="A" name={`A · ${A.label}`} fill="#9DB7EA" radius={[3, 3, 0, 0]} />
                <Bar dataKey="B" name={`B · ${B.label}`} fill="var(--men)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Events">
          {[['A', A], ['B', B]].map(([k, X]) => {
            const ev = evIn(X.from, X.to);
            return (
              <div key={k} className="mb-4 last:mb-0">
                <div className="mb-1 text-xs font-medium text-mute">{k} · {X.label}</div>
                {ev.length ? <ul className="space-y-1">{ev.map((e) => <li key={e.id} className="flex gap-2 text-sm"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-evt" />{e.name}</li>)}</ul> : <EmptyState icon={CalendarDays}>No events in this period.</EmptyState>}
              </div>
            );
          })}
        </Panel>
      </div>
    </div>
  );
}
