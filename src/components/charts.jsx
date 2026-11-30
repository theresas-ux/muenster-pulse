import { ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts';
import { days, events, eventsOn, fmt, fmtShort, fmtDate, COLORS } from '../lib/data';
import { axisProps, LegendTop } from './ui';

// single-day events + start of multi-day events, excluding background periods
const MARKERS = events.filter((e) => !['school', 'unibreak', 'sales'].includes(e.id)).map((e) => ({ date: e.start, name: e.name }));

const TimelineTip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  const ev = eventsOn(label).filter((e) => !['school', 'unibreak'].includes(e.id));
  return (
    <div className="bg-white border border-line rounded-lg shadow-sm px-3 py-2 text-xs max-w-[240px]">
      <div className="font-medium text-ink mb-1">{fmtDate(label, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</div>
      {payload.filter((p) => p.dataKey !== 'rainBand').map((p) => (
        <div key={p.dataKey} className="flex gap-2 text-mute">
          <span className="inline-block w-2 h-2 mt-1 rounded-full" style={{ background: p.stroke }} />{p.name}
          <span className="ml-auto pl-3 font-medium text-ink tnum">{fmt(p.value)}</span>
        </div>
      ))}
      <div className="text-mute mt-1">{fmt(d.temp, 1)} °C · {fmt(d.precip, 1)} mm rain</div>
      {ev.length > 0 && <div className="mt-1 pt-1 border-t border-line text-[#8A6212] font-medium">{ev.map((e) => e.name).join(', ')}</div>}
    </div>
  );
};

export function TimelineChart({ selected, height = 340, data = days, series = ['ped', 'men', 'trends'], onSelect }) {
  const rows = data.map((d) => ({ ...d, rainBand: d.rainy ? 1 : 0 }));
  const S = {
    ped: { key: 'pedestrians', name: 'Pedestrians', color: COLORS.ped, axis: 'l' },
    men: { key: 'mentions', name: 'Total mentions (simulated)', color: COLORS.men, axis: 'r', dashed: true },
    trends: { key: 'trends', name: 'Google search interest (0–100)', color: '#1F4FA8', axis: 'r2' },
  };
  const active = series.map((s) => S[s]);
  return (
    <div>
      <LegendTop items={[...active.map((s) => ({ label: s.name, color: s.color, dashed: s.dashed })), { label: 'Rainy day (≥1 mm)', color: COLORS.rain, area: true }, { label: 'Event', color: COLORS.evt, dashed: true }]} />
      <div style={{ height }}>
        <ResponsiveContainer>
          <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barCategoryGap={0}
            onClick={(e) => onSelect && e?.activeLabel && onSelect(e.activeLabel)}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="date" tickFormatter={fmtShort} {...axisProps} minTickGap={28} />
            <YAxis yAxisId="l" {...axisProps} tickFormatter={(v) => `${Math.round(v / 1000)}k`} width={44}
              label={{ value: 'Pedestrians / day', angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: COLORS.ped }, dx: 4, dy: 50 }} />
            <YAxis yAxisId="r" orientation="right" {...axisProps} width={48} hide={!series.includes('men')}
              label={{ value: 'Mentions / day', angle: 90, position: 'insideRight', style: { fontSize: 11, fill: COLORS.men }, dy: 40 }} />
            <YAxis yAxisId="r2" orientation="right" domain={[0, 100]} hide />
            <YAxis yAxisId="rain" domain={[0, 1]} hide />
            <Bar yAxisId="rain" dataKey="rainBand" fill={COLORS.rain} isAnimationActive={false} legendType="none" />
            {MARKERS.map((m) => <ReferenceLine key={m.name} yAxisId="l" x={m.date} stroke={COLORS.evt} strokeDasharray="4 4" strokeWidth={1.5} />)}
            {selected && <ReferenceLine yAxisId="l" x={selected} stroke="#111827" strokeWidth={1.5} label={{ value: 'Selected', position: 'top', fontSize: 11, fill: '#111827' }} />}
            {active.map((s) => (
              <Line key={s.key} yAxisId={s.axis} dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2} dot={false}
                strokeDasharray={s.dashed ? '5 4' : undefined} isAnimationActive={false} />
            ))}
            <Tooltip content={<TimelineTip />} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
