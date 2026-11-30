import { ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { AlertTriangle } from 'lucide-react';
import { Panel, TooltipCard, LegendRow, WhatThisMeans, SortTable, axisProps } from '../components/blocks';
import { Badge } from '../components/ui';
import { days, forecast, fmt, fmtK, fmtShort, fmtDate, WEEKDAYS, weekdayMean } from '../lib/data';

const FTip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload, rows = [];
  if (p.actual != null) rows.push({ label: 'Actual', color: 'var(--ped)', value: fmt(p.actual) });
  if (p.forecast != null && p.actual == null) rows.push({ label: 'Forecast', color: 'var(--ped)', value: fmt(p.forecast) });
  if (p.band && p.actual == null) rows.push({ label: '95% range', value: `${fmtK(p.band[0])} – ${fmtK(p.band[1])}` });
  return <TooltipCard title={fmtDate(label, { weekday: 'long', day: 'numeric', month: 'short' })} rows={rows} />;
};

export default function Forecast() {
  const hist = days.slice(-21).map((d) => ({ date: d.date, actual: d.pedestrians }));
  const last = hist.at(-1);
  const data = [...hist.slice(0, -1), { ...last, forecast: last.actual, band: [last.actual, last.actual] }, ...forecast.points.map((p) => ({ date: p.date, forecast: p.forecast, band: [p.lo, p.hi] }))];
  const total = forecast.points.reduce((s, p) => s + p.forecast, 0);
  const peak = forecast.points.reduce((a, b) => (b.forecast > a.forecast ? b : a));
  return (
    <div className="space-y-6">
      <div className="flex gap-3 rounded-card border border-[#F1D9A0] bg-[#FDF8EC] px-5 py-3.5 text-sm text-[#5C4310] dark:border-[#5A4512] dark:bg-[#2A2210] dark:text-[#F0CD7A]">
        <AlertTriangle size={18} className="mt-0.5 shrink-0" />
        <p>This is a simple demo forecast based on the weekday average, the current seasonal level and known events. It ignores the weather forecast. Do not use it for planning decisions.</p>
      </div>
      <WhatThisMeans>Expect about {fmt(total)} pedestrians over the next 7 days, with {WEEKDAYS[peak.dow]} as the busiest day (~{fmtK(peak.forecast)}). The shaded band shows how uncertain this is.</WhatThisMeans>
      <Panel title={`Pedestrian forecast: ${fmtDate(forecast.points[0].date)} – ${fmtDate(forecast.points.at(-1).date)}`} right={<Badge variant="mixed">Model output</Badge>}>
        <LegendRow items={[{ label: 'Actual pedestrians (real)', color: 'var(--ped)' }, { label: 'Forecast', color: 'var(--ped)', dashed: true }, { label: '95% uncertainty range', color: 'color-mix(in srgb, var(--ped) 25%, transparent)', area: true }]} />
        <div className="mt-3 h-80">
          <ResponsiveContainer>
            <ComposedChart data={data} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="date" tickFormatter={fmtShort} {...axisProps} minTickGap={24} />
              <YAxis {...axisProps} width={44} tickFormatter={fmtK} />
              <ReferenceLine x={last.date} stroke="var(--axis)" strokeDasharray="3 3" label={{ value: 'End of data', position: 'top', fontSize: 11, fill: 'var(--axis)' }} />
              <Area dataKey="band" fill="var(--ped)" fillOpacity={0.15} stroke="none" isAnimationActive={false} />
              <Line dataKey="actual" stroke="var(--ped)" strokeWidth={2} dot={false} isAnimationActive={false} />
              <Line dataKey="forecast" stroke="var(--ped)" strokeWidth={2} strokeDasharray="6 4" dot={{ r: 3 }} isAnimationActive={false} />
              <Tooltip content={<FTip />} cursor={{ stroke: 'var(--axis)', strokeDasharray: '3 3' }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel title="Daily forecast" className="xl:col-span-2" bodyClass="px-3">
          <SortTable rowKey={(p) => p.date} rows={forecast.points} columns={[
            { key: 'date', label: 'Date', sort: (p) => p.date, render: (p) => fmtDate(p.date, { weekday: 'short', day: 'numeric', month: 'short' }) },
            { key: 'forecast', label: 'Forecast', right: true, sort: (p) => p.forecast, render: (p) => <span className="font-medium">{fmt(p.forecast)}</span> },
            { key: 'lo', label: 'Low (95%)', right: true, render: (p) => fmt(p.lo) },
            { key: 'hi', label: 'High (95%)', right: true, render: (p) => fmt(p.hi) },
            { key: 'ev', label: 'Known events', render: () => <span className="text-mute">None</span> },
          ]} />
        </Panel>
        <Panel title="How it works">
          <ul className="list-disc space-y-2 pl-4 text-sm text-mute">
            <li>Weekday average without holidays, e.g. {WEEKDAYS[6]}: {fmt(weekdayMean[6])}.</li>
            <li>Seasonal level from the last 14 days: {fmt(forecast.level * 100)}% of the period average.</li>
            <li>No events are known for these 7 days, so there is no event adjustment.</li>
            <li>Range: ±1.96 × residual standard deviation of the last 21 days ({fmt(forecast.std)}), widening with the horizon.</li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}
