import { useState } from 'react';
import { Printer, CalendarDays, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../components/ui';
import { KpiCard, Panel, EmptyState, SortTable } from '../components/blocks';
import { MainChart, ShareBars, HourHeatmap } from '../components/charts';
import { weeks, aggregate, anomalies, events, fmt, fmtDate, fmtPct, WD_SHORT } from '../lib/data';
import { recommendations, PRIORITY_ORDER } from '../lib/recs';
import { RecCard } from './Recommendations';

export default function Report() {
  const [wi, setWi] = useState(String(Math.max(0, weeks.length - 2)));
  const i = +wi, w = weeks[i], prev = weeks[i - 1];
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
        <label className="flex items-center gap-2 text-sm text-mute">Week
          <select value={wi} onChange={(e) => setWi(e.target.value)} className="h-9 rounded-lg border border-line bg-card px-3 text-sm text-ink">{weeks.map((x, k) => <option key={x.start} value={k}>{x.label}</option>)}</select>
        </label>
        <Button onClick={exportPdf} className="ml-auto"><Printer size={16} />Export as PDF</Button>
      </div>
      <header className="border-b border-line pb-4">
        <div className="text-xs font-medium uppercase tracking-wide text-mute">Münster Pulse · Weekly report</div>
        <h2 className="mt-1 text-2xl font-semibold">{fmtDate(w.start, { day: 'numeric', month: 'long' })} – {fmtDate(w.end, { day: 'numeric', month: 'long', year: 'numeric' })}</h2>
        <p className="mt-1 text-sm text-mute">Pedestrian counts Ludgeristraße, Google Trends and weather: real data. Channel mentions: simulated. {w.days.length < 7 && `Partial week: ${w.days.length} days of data.`}</p>
      </header>
      <div className="grid grid-cols-2 gap-x-10 gap-y-8 xl:grid-cols-4">
        <KpiCard label="Pedestrians (Ø per day)" value={A.pedestrians / A.n} format={(v) => fmt(Math.round(v))} delta={d('pedestrians')} deltaLabel="vs. previous week" source="real" />
        <KpiCard label="Mentions (Ø per day)" value={A.mentions / A.n} format={(v) => fmt(Math.round(v))} delta={d('mentions')} deltaLabel="vs. previous week" source="sim" />
        <KpiCard label="Google search interest (Ø)" value={A.trends} format={(v) => fmt(v, 1)} delta={P ? A.trends / P.trends - 1 : null} deltaLabel="vs. previous week" source="real" />
        <KpiCard label="Weather (Ø)" value={A.temp} format={(v) => fmt(v, 1)} unit="°C" sub={`${fmt(A.precip, 1)} mm · ${A.rainyDays} rainy days · ${fmt(A.sun, 1)} h sun`} source="real" />
      </div>
      <Panel title="Daily development" source="mixed"><MainChart data={w.days} height={240} defaultOn={['mentions', 'trends', 'events']} brush={false} showToggles={false} /></Panel>
      <div className="grid grid-cols-1 gap-x-16 gap-y-16 xl:grid-cols-2">
        <Panel title="Share of mentions (week)" source="sim"><ShareBars totals={A.channels} /></Panel>
        <Panel title="Events and anomalies">
          <div className="mb-1 text-xs font-medium text-mute">Events</div>
          {ev.length ? <ul className="mb-4 space-y-1">{ev.map((e) => <li key={e.id} className="flex gap-2 text-sm"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-evt" />{e.name}</li>)}</ul> : <EmptyState icon={CalendarDays}>No events this week.</EmptyState>}
          <div className="mb-1 text-xs font-medium text-mute">Anomaly days (more than 2 standard deviations)</div>
          {an.length ? <SortTable rowKey={(a) => a.date} rows={an} columns={[
            { key: 'date', label: 'Day', render: (a) => `${WD_SHORT[a.dow]} ${fmtDate(a.date, { day: 'numeric', month: 'short' })}` },
            { key: 'dev', label: 'Deviation', right: true, render: (a) => <span className={a.z > 0 ? 'text-up' : 'text-down'}>{fmtPct(a.pedestrians / a.exp - 1)}</span> },
            { key: 'explanation', label: 'Explanation' },
          ]} /> : <EmptyState icon={CheckCircle2}>No anomaly days this week.</EmptyState>}
        </Panel>
      </div>
      <Panel title="Hourly pattern this week" source="real"><HourHeatmap list={w.days} /></Panel>
      <section className="print-break">
        <h3 className="mb-4 text-sm font-medium text-mute">Top 3 recommendations</h3>
        <div className="grid grid-cols-1 gap-x-16 gap-y-16 xl:grid-cols-3">{top3.map((r) => <RecCard key={r.id} r={r} compact />)}</div>
      </section>
    </div>
  );
}
