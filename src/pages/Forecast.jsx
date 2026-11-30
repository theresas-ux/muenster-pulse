import { ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { AlertTriangle } from 'lucide-react';
import { Card, Badge, axisProps, LegendTop, Table, Th, Td } from '../components/ui';
import { days, forecast, fmt, fmtShort, fmtDate, COLORS, WEEKDAYS, weekdayMean, residStd } from '../lib/data';

const FTip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="bg-white border border-line rounded-lg shadow-sm px-3 py-2 text-xs">
      <div className="font-medium mb-1">{fmtDate(label, { weekday: 'short', day: 'numeric', month: 'short' })}</div>
      {p.actual != null && <div className="text-mute">Actual: <span className="text-ink font-medium tnum">{fmt(p.actual)}</span></div>}
      {p.forecast != null && <div className="text-mute">Forecast: <span className="text-ink font-medium tnum">{fmt(p.forecast)}</span></div>}
      {p.band && <div className="text-mute">95% range: <span className="tnum">{fmt(p.band[0])} – {fmt(p.band[1])}</span></div>}
    </div>
  );
};

export default function Forecast() {
  const hist = days.slice(-21).map((d) => ({ date: d.date, actual: d.pedestrians }));
  const last = hist.at(-1);
  const fc = forecast.points.map((p) => ({ date: p.date, forecast: p.forecast, band: [p.lo, p.hi] }));
  const data = [...hist.slice(0, -1), { ...last, forecast: last.actual, band: [last.actual, last.actual] }, ...fc];
  const total = forecast.points.reduce((s, p) => s + p.forecast, 0);
  return (
    <div className="space-y-6">
      <div className="flex gap-3 rounded-card border border-[#F1D9A0] bg-[#FDF8EC] px-4 py-3 text-sm text-[#5C4310]">
        <AlertTriangle size={18} className="shrink-0 mt-0.5" />
        <p>This is a simple demo forecast. It uses the weekday average, the current seasonal level and known events. It does not include a weather forecast. Do not use it for planning decisions.</p>
      </div>
      <Card title={`Pedestrian forecast: ${fmtDate(forecast.points[0].date)} – ${fmtDate(forecast.points.at(-1).date)}`} badge={<span className="inline-flex items-center rounded-full border border-gray-300 px-2 py-0.5 text-[11px] font-medium text-mute">Model output</span>}>
        <LegendTop items={[{ label: 'Actual pedestrians (real)', color: COLORS.ped }, { label: 'Forecast', color: COLORS.ped, dashed: true }, { label: '95% uncertainty range', color: '#CFE7E9', area: true }]} />
        <div className="h-80">
          <ResponsiveContainer>
            <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="date" tickFormatter={fmtShort} {...axisProps} minTickGap={20} />
              <YAxis {...axisProps} width={44} tickFormatter={(v) => `${Math.round(v / 1000)}k`} label={{ value: 'Pedestrians / day', angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: COLORS.ped }, dx: 6, dy: 50 }} />
              <ReferenceLine x={last.date} stroke="#9CA3AF" strokeDasharray="3 3" label={{ value: 'End of data', position: 'top', fontSize: 11, fill: '#6B7280' }} />
              <Area dataKey="band" fill="#CFE7E9" stroke="none" isAnimationActive={false} />
              <Line dataKey="actual" stroke={COLORS.ped} strokeWidth={2} dot={false} isAnimationActive={false} />
              <Line dataKey="forecast" stroke={COLORS.ped} strokeWidth={2} strokeDasharray="6 4" dot={{ r: 3 }} isAnimationActive={false} />
              <Tooltip content={<FTip />} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card title="Daily forecast" pad={false} className="xl:col-span-2">
          <Table>
            <thead><tr><Th>Date</Th><Th right>Forecast</Th><Th right>Low (95%)</Th><Th right>High (95%)</Th><Th>Known events</Th></tr></thead>
            <tbody>{forecast.points.map((p) => (
              <tr key={p.date}><Td>{fmtDate(p.date, { weekday: 'short', day: 'numeric', month: 'short' })}</Td><Td right className="font-medium">{fmt(p.forecast)}</Td><Td right>{fmt(p.lo)}</Td><Td right>{fmt(p.hi)}</Td><Td className="text-mute">None</Td></tr>
            ))}</tbody>
          </Table>
        </Card>
        <Card title="How it works">
          <ul className="space-y-2 text-sm text-mute list-disc pl-4">
            <li>Weekday average without holidays, e.g. {WEEKDAYS[6]}: {fmt(weekdayMean[6])}.</li>
            <li>Seasonal level from the last 14 days: {fmt(forecast.level * 100)}% of the period average. January is typically below the pre-Christmas weeks.</li>
            <li>No events are known for these 7 days, so there is no event adjustment.</li>
            <li>Range: ±1.96 × residual standard deviation of the last 21 days ({fmt(forecast.std)}), widening with the forecast horizon.</li>
          </ul>
          <div className="mt-4 text-sm">7-day total: <strong className="tnum">{fmt(total)}</strong></div>
        </Card>
      </div>
    </div>
  );
}
