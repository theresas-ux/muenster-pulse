import { useState } from 'react';
import { Printer } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Cell } from 'recharts';
import { Card, Badge, Select, KPI, axisProps, Table, Th, Td, Empty } from '../components/ui';
import { TimelineChart } from '../components/charts';
import { weeks, aggregate, anomalies, events, channels, CHANNEL_COLORS, fmt, fmtDate, fmtPct, COLORS, WD_SHORT } from '../lib/data';
import { recommendations, PRIORITY_ORDER } from '../lib/recs';
import { RecCard } from './Recommendations';

export default function Report() {
  const [wi, setWi] = useState(String(weeks.length - 2));
  const i = +wi, w = weeks[i], prev = weeks[i - 1];
  const A = aggregate(w.days), P = prev ? aggregate(prev.days) : null;
  const per = (x, n) => x / n;
  const d = (k) => (P ? per(A[k], A.n) / per(P[k], P.n) - 1 : null);
  const an = anomalies.filter((a) => a.date >= w.start && a.date <= w.end);
  const ev = events.filter((e) => !(e.end < w.start || e.start > w.end));
  const top3 = [...recommendations].sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]).slice(0, 3);
  const ch = channels.map((c) => ({ id: c.id, label: c.label, n: A.channels[c.id] }));

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center gap-4">
        <Select label="Week" value={wi} onChange={setWi} options={weeks.map((x, k) => ({ value: String(k), label: x.label }))} />
        <button onClick={() => window.print()} className="ml-auto inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-navy text-white text-sm font-medium hover:bg-[#1A2D55]">
          <Printer size={16} />Export as PDF
        </button>
      </div>

      <header className="border-b border-line pb-4">
        <div className="text-xs font-medium text-mute uppercase tracking-wide">Münster Pulse · Weekly report</div>
        <h2 className="text-2xl font-semibold text-ink mt-1">{fmtDate(w.start, { day: 'numeric', month: 'long' })} – {fmtDate(w.end, { day: 'numeric', month: 'long', year: 'numeric' })}</h2>
        <p className="text-sm text-mute mt-1">Ludgeristraße pedestrian counts (real), Google Trends and weather (real), channel mentions (simulated). {w.days.length < 7 && `Partial week: ${w.days.length} days of data.`}</p>
      </header>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-6">
        <KPI label="Pedestrians (Ø per day)" value={fmt(A.pedestrians / A.n)} delta={d('pedestrians')} deltaLabel="vs. previous week" badge={<Badge kind="real" />} />
        <KPI label="Mentions (Ø per day)" value={fmt(A.mentions / A.n)} delta={d('mentions')} deltaLabel="vs. previous week" badge={<Badge kind="sim" />} />
        <KPI label="Google search interest (Ø)" value={fmt(A.trends, 1)} delta={P ? A.trends / P.trends - 1 : null} deltaLabel="vs. previous week" badge={<Badge kind="real" />} />
        <KPI label="Weather" value={fmt(A.temp, 1)} unit="°C" sub={`${fmt(A.precip, 1)} mm · ${A.rainyDays} rainy days · ${fmt(A.sun, 1)} h sun`} badge={<Badge kind="real" />} />
      </div>

      <Card title="Daily development" badge={<Badge kind="mixed" />}>
        <TimelineChart data={w.days} height={260} />
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card title="Mentions by channel (week total)" badge={<Badge kind="sim" />}>
          <div className="h-60">
            <ResponsiveContainer>
              <BarChart data={ch} layout="vertical" margin={{ left: 0, right: 16 }}>
                <CartesianGrid horizontal={false} />
                <XAxis type="number" {...axisProps} />
                <YAxis type="category" dataKey="label" width={128} {...axisProps} />
                <Bar dataKey="n" barSize={14} radius={[0, 4, 4, 0]} isAnimationActive={false}>{ch.map((c) => <Cell key={c.id} fill={CHANNEL_COLORS[c.id]} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title="Events and anomalies">
          <div className="text-xs font-medium text-mute mb-1">Events</div>
          {ev.length ? <ul className="mb-4 space-y-1">{ev.map((e) => <li key={e.id} className="text-sm flex gap-2"><span className="mt-1.5 w-2 h-2 rounded-full bg-evt shrink-0" />{e.name}</li>)}</ul> : <Empty>No events this week.</Empty>}
          <div className="text-xs font-medium text-mute mb-1">Anomalies (more than 2 standard deviations)</div>
          {an.length ? (
            <Table><tbody>{an.map((a) => (
              <tr key={a.date}><Td>{WD_SHORT[a.dow]} {fmtDate(a.date, { day: 'numeric', month: 'short' })}</Td><Td right className={a.z > 0 ? 'text-up' : 'text-down'}>{fmtPct(a.pedestrians / a.exp - 1)}</Td><Td className="text-mute">{a.explanation}</Td></tr>
            ))}</tbody></Table>
          ) : <Empty>No anomaly days this week.</Empty>}
        </Card>
      </div>

      <section className="print-break">
        <h3 className="text-[15px] font-semibold text-ink mb-4">Top 3 recommendations</h3>
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">{top3.map((r) => <RecCard key={r.id} r={r} compact />)}</div>
      </section>
      <p className="text-xs text-mute">Demo report. Channel mentions are simulated, pedestrian counts, Google Trends and weather are real.</p>
    </div>
  );
}
