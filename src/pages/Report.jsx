import { useState } from 'react';
import { Printer } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Tabs, TabsList, TabsTrigger, Popover, PopoverTrigger, PopoverContent, cn } from '../components/ui';
import { CalendarPicker, triggerLight } from '../components/pickers';
import { KpiCard, Panel, EmptyState, SortTable } from '../components/blocks';
import { MainChart, ShareBars, HourHeatmap } from '../components/charts';
import { days, weeks, aggregate, anomalies, events, fmt, fmtDate, fmtPct, WD_SHORT } from '../lib/data';

// ---- reporting periods, derived from the data (works automatically when more data is added)
const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const MONTHS = (() => {
  const keys = [...new Set(days.map((d) => d.date.slice(0, 7)))];
  const first = days[0].date.slice(0, 4), last = days.at(-1).date.slice(0, 4);
  const out = [];
  for (let y = +first; y <= +last; y++) for (let m = 1; m <= 12; m++) {
    const key = `${y}-${String(m).padStart(2, '0')}`, l = days.filter((d) => d.date.startsWith(key));
    out.push({ key, y, m, days: l, total: daysIn(y, m), available: keys.includes(key), start: `${key}-01`, end: `${key}-${daysIn(y, m)}`, label: fmtDate(`${key}-15`, { month: 'long', year: 'numeric' }) });
  }
  return out;
})();
const YEARS = [...new Set(days.map((d) => d.date.slice(0, 4)))].map((y) => {
  const l = days.filter((d) => d.date.startsWith(y)), total = (+y % 4 === 0 ? 366 : 365);
  return { key: y, days: l, total, available: l.length >= total * 0.9, start: `${y}-01-01`, end: `${y}-12-31`, label: y };
});
const TYPES = { week: 'Weekly', month: 'Monthly', year: 'Yearly' };

function PeriodGrid({ items, value, onChange, cols = 'grid-cols-3' }) {
  const [open, setOpen] = useState(false);
  const cur = items.find((x) => x.key === value);
  const years = [...new Set(items.map((x) => String(x.y ?? x.key)))];
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><button type="button" className={triggerLight}>{cur?.label}</button></PopoverTrigger>
      <PopoverContent align="start" className="w-[300px] p-3">
        {years.map((y) => (
          <div key={y} className="mb-3 last:mb-0">
            {items[0].m && <div className="mb-2 text-[13px] font-medium">{y}</div>}
            <div className={cn('grid gap-1', cols)}>
              {items.filter((x) => String(x.y ?? x.key) === y).map((x) => (
                <button key={x.key} type="button" disabled={!x.available} onClick={() => { onChange(x.key); setOpen(false); }}
                  title={x.available ? `${x.days.length} of ${x.total} days with data` : 'Not enough data for this period'}
                  className={cn('rounded px-2 py-2 text-[13px] transition-colors', x.key === value ? 'bg-ink text-page' : 'hover:bg-soft', !x.available && 'cursor-not-allowed text-mute/40 line-through hover:bg-transparent')}>
                  {x.m ? fmtDate(`${x.key}-15`, { month: 'short' }) : x.key}
                </button>
              ))}
            </div>
          </div>
        ))}
        <p className="mt-2 text-[11px] text-mute">{items[0].m ? 'Months without data are greyed out.' : 'A yearly report needs data for (almost) the whole year.'}</p>
      </PopoverContent>
    </Popover>
  );
}
import { recommendations, PRIORITY_ORDER } from '../lib/recs';
import { RecCard } from './Recommendations';

export default function Report() {
  const [type, setType] = useState('week');
  const [wk, setWk] = useState(weeks[Math.max(0, weeks.length - 2)].start);
  const [mo, setMo] = useState((MONTHS.filter((m) => m.available).sort((a, b) => b.days.length - a.days.length)[0] ?? MONTHS[0]).key);
  const [yr, setYr] = useState((YEARS.find((y) => y.available) ?? YEARS[0]).key);
  const yearOk = YEARS.some((y) => y.available);
  const list = type === 'week' ? weeks.map((x) => ({ ...x, key: x.start })) : type === 'month' ? MONTHS.filter((m) => m.available) : YEARS;
  const curKey = type === 'week' ? wk : type === 'month' ? mo : yr;
  const i = Math.max(0, list.findIndex((x) => x.key === curKey)), w = list[i], prev = i > 0 && list[i - 1].days.length ? list[i - 1] : null;
  const unit = { week: 'week', month: 'month', year: 'year' }[type];
  const A = aggregate(w.days), P = prev ? aggregate(prev.days) : null;
  const d = (k) => (P ? A[k] / A.n / (P[k] / P.n) - 1 : null);
  const an = anomalies.filter((a) => a.date >= w.start && a.date <= w.end);
  const ev = events.filter((e) => !(e.end < w.start || e.start > w.end));
  const top3 = [...recommendations].sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]).slice(0, 3);
  const exportPdf = () => {
    const done = () => { toast.success('Report exported', { description: 'Choose "Save as PDF" in the print dialog to keep a copy.' }); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
  };
  return (
    <div className="space-y-16">
      <div className="no-print flex flex-wrap items-center gap-4">
        <Tabs value={type} onValueChange={setType}>
          <TabsList>
            <TabsTrigger value="week">Weekly</TabsTrigger>
            <TabsTrigger value="month">Monthly</TabsTrigger>
            <TabsTrigger value="year" disabled={!yearOk} title={yearOk ? '' : 'Needs data for a full year'} className="disabled:cursor-not-allowed disabled:opacity-40">Yearly</TabsTrigger>
          </TabsList>
        </Tabs>
        {type === 'week' && <CalendarPicker mode="week" value={wk} onChange={setWk} ariaLabel="Choose week" />}
        {type === 'month' && <PeriodGrid items={MONTHS} value={mo} onChange={setMo} />}
        {type === 'year' && <PeriodGrid items={YEARS} value={yr} onChange={setYr} cols="grid-cols-4" />}
        {!yearOk && <span className="text-xs text-mute">Yearly report available once a full year of data exists.</span>}
        <Button onClick={exportPdf} className="ml-auto"><Printer size={16} />Export as PDF</Button>
      </div>
      <header className="border-b border-line pb-4">
        <div className="text-xs font-medium uppercase tracking-wide text-mute">Münster Pulse · {TYPES[type]} report</div>
        <h2 className="display mt-2 text-[40px]">{type === 'week' ? `${fmtDate(w.start, { day: 'numeric', month: 'long' })} – ${fmtDate(w.end, { day: 'numeric', month: 'long', year: 'numeric' })}` : w.label}</h2>
        <p className="mt-1 text-sm text-mute">Pedestrian counts Ludgeristraße, Google Trends and weather: real data. Channel mentions: simulated. {w.days.length < (type === 'week' ? 7 : w.total) && `Partial ${unit}: ${w.days.length} days of data.`}</p>
      </header>
      <div className="grid grid-cols-2 gap-x-10 gap-y-8 xl:grid-cols-4">
        <KpiCard label="Pedestrians (Ø per day)" value={A.pedestrians / A.n} format={(v) => fmt(Math.round(v))} delta={d('pedestrians')} deltaLabel={`vs. previous ${unit}`} source="real" />
        <KpiCard label="Mentions (Ø per day)" value={A.mentions / A.n} format={(v) => fmt(Math.round(v))} delta={d('mentions')} deltaLabel={`vs. previous ${unit}`} source="sim" />
        <KpiCard label="Google search interest (Ø)" value={A.trends} format={(v) => fmt(v, 1)} delta={P ? A.trends / P.trends - 1 : null} deltaLabel={`vs. previous ${unit}`} source="real" />
        <KpiCard label="Weather (Ø)" value={A.temp} format={(v) => fmt(v, 1)} unit="°C" sub={`${fmt(A.precip, 1)} mm · ${A.rainyDays} rainy days · ${fmt(A.sun, 1)} h sun`} source="real" />
      </div>
      <Panel title="Daily development" source="mixed"><MainChart data={w.days} height={240} defaultOn={['mentions', 'trends', 'events']} brush={false} showToggles={false} /></Panel>
      <div className="grid grid-cols-1 gap-x-16 gap-y-16 xl:grid-cols-2">
        <Panel title={`Share of mentions (${unit})`} source="sim"><ShareBars totals={A.channels} /></Panel>
        <Panel title="Events and anomalies">
          <div className="mb-1 text-xs font-medium text-mute">Events</div>
          {ev.length ? <ul className="mb-4 space-y-1">{ev.map((e) => <li key={e.id} className="flex gap-2 text-sm"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-evt" />{e.name}</li>)}</ul> : <EmptyState>No events in this {unit}.</EmptyState>}
          <div className="mb-1 text-xs font-medium text-mute">Anomaly days (more than 2 standard deviations)</div>
          {an.length ? <SortTable rowKey={(a) => a.date} rows={an} columns={[
            { key: 'date', label: 'Day', render: (a) => `${WD_SHORT[a.dow]} ${fmtDate(a.date, { day: 'numeric', month: 'short' })}` },
            { key: 'dev', label: 'Deviation', right: true, render: (a) => <span className={a.z > 0 ? 'text-up' : 'text-down'}>{fmtPct(a.pedestrians / a.exp - 1)}</span> },
            { key: 'explanation', label: 'Explanation' },
          ]} /> : <EmptyState>No anomaly days in this {unit}.</EmptyState>}
        </Panel>
      </div>
      <Panel title={`Hourly pattern this ${unit}`} source="real"><HourHeatmap list={w.days} /></Panel>
      <section className="print-break">
        <h3 className="mb-4 text-sm font-medium text-mute">Top 3 recommendations</h3>
        <div className="grid grid-cols-1 gap-x-16 gap-y-16 xl:grid-cols-3">{top3.map((r) => <RecCard key={r.id} r={r} compact />)}</div>
      </section>
    </div>
  );
}
