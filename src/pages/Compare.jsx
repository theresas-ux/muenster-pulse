import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, Badge, Select, Tip, axisProps, LegendTop, Table, Th, Td, Empty } from '../components/ui';
import { days, dates, weeks, byDate, aggregate, channels, events, fmt, fmtPct, fmtDate, COLORS } from '../lib/data';

const evIn = (a, b) => events.filter((e) => !(e.end < a || e.start > b));

export default function Compare() {
  const [mode, setMode] = useState('day');
  const [a, setA] = useState(dates.at(-8));
  const [b, setB] = useState(dates.at(-1));
  const [wa, setWa] = useState(String(weeks.length - 3));
  const [wb, setWb] = useState(String(weeks.length - 2));

  const pick = (key) => {
    if (mode === 'day') { const d = byDate[key]; return { label: fmtDate(key, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }), agg: aggregate([d]), from: key, to: key }; }
    const w = weeks[+key]; return { label: w.label, agg: aggregate(w.days), from: w.start, to: w.end };
  };
  const A = pick(mode === 'day' ? a : wa), B = pick(mode === 'day' ? b : wb);
  const dayOpts = days.map((d) => ({ value: d.date, label: fmtDate(d.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) }));
  const weekOpts = weeks.map((w, i) => ({ value: String(i), label: w.label }));
  const avgNote = mode === 'week' ? ' (sum)' : '';
  const rows = [
    ['Pedestrians' + avgNote, A.agg.pedestrians, B.agg.pedestrians, 0, 'Real'],
    ['Total mentions' + avgNote, A.agg.mentions, B.agg.mentions, 0, 'Simulated'],
    ['Google search interest (Ø)', A.agg.trends, B.agg.trends, 1, 'Real'],
    ['Temperature (Ø °C)', A.agg.temp, B.agg.temp, 1, 'Real', true],
    ['Precipitation (mm)', A.agg.precip, B.agg.precip, 1, 'Real', true],
    ['Sunshine (h)', A.agg.sun, B.agg.sun, 1, 'Real', true],
    ['Positive sentiment share', A.agg.sentiment.pos / A.agg.mentions * 100, B.agg.sentiment.pos / B.agg.mentions * 100, 1, 'Simulated', true],
  ];
  const chData = channels.map((c) => ({ label: c.label, A: A.agg.channels[c.id], B: B.agg.channels[c.id] }));

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-end gap-4">
          <div className="inline-flex rounded-lg border border-line p-0.5" role="tablist">
            {['day', 'week'].map((m) => (
              <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
                className={`h-8 px-4 rounded-md text-sm ${mode === m ? 'bg-navy text-white' : 'text-mute hover:text-ink'}`}>{m === 'day' ? 'Two days' : 'Two weeks'}</button>
            ))}
          </div>
          {mode === 'day' ? (<>
            <Select label="A" value={a} onChange={setA} options={dayOpts} />
            <Select label="B" value={b} onChange={setB} options={dayOpts} />
          </>) : (<>
            <Select label="A" value={wa} onChange={setWa} options={weekOpts} />
            <Select label="B" value={wb} onChange={setWb} options={weekOpts} />
          </>)}
        </div>
      </Card>

      <Card title="Key figures" pad={false}>
        <Table>
          <thead><tr><Th>Metric</Th><Th right>A · {A.label}</Th><Th right>B · {B.label}</Th><Th right>B vs. A</Th><Th>Source</Th></tr></thead>
          <tbody>{rows.map(([k, x, y, dec, src, neutral]) => {
            const ch = x ? y / x - 1 : null;
            return (
              <tr key={k}><Td className="font-medium">{k}</Td><Td right>{fmt(x, dec)}</Td><Td right>{fmt(y, dec)}</Td>
                <Td right className={neutral ? 'text-mute' : ch >= 0 ? 'text-up' : 'text-down'}>{neutral ? fmt(y - x, dec) : fmtPct(ch, 1)}</Td>
                <Td><Badge kind={src === 'Real' ? 'real' : 'sim'} /></Td></tr>
            );
          })}</tbody>
        </Table>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card title="Mentions by channel" badge={<Badge kind="sim" />} className="xl:col-span-2">
          <LegendTop items={[{ label: `A · ${A.label}`, color: '#9DB7EA', area: true }, { label: `B · ${B.label}`, color: COLORS.men, area: true }]} />
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={chData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" {...axisProps} interval={0} tick={{ fontSize: 10, fill: '#6B7280' }} />
                <YAxis {...axisProps} width={48} />
                <Tooltip content={<Tip labelFmt={(l) => l} />} cursor={{ fill: '#F3F4F6' }} />
                <Bar dataKey="A" name="A" fill="#9DB7EA" radius={[3, 3, 0, 0]} />
                <Bar dataKey="B" name="B" fill={COLORS.men} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title="Events">
          {[['A', A], ['B', B]].map(([k, X]) => {
            const ev = evIn(X.from, X.to);
            return (
              <div key={k} className="mb-4 last:mb-0">
                <div className="text-xs font-medium text-mute mb-1">{k} · {X.label}</div>
                {ev.length ? <ul className="space-y-1">{ev.map((e) => <li key={e.id} className="text-sm flex gap-2"><span className="mt-1.5 w-2 h-2 rounded-full bg-evt shrink-0" />{e.name}</li>)}</ul> : <Empty>No events in this period.</Empty>}
              </div>
            );
          })}
        </Card>
      </div>
    </div>
  );
}
