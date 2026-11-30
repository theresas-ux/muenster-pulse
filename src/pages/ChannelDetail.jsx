import { useParams, Navigate } from 'react-router-dom';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { useDay } from '../components/Layout';
import { Card, Badge, KPI, Tip, axisProps, LegendTop } from '../components/ui';
import { channelById, days, byDate, CHANNEL_COLORS, COLORS, fmt, fmtShort, corrWithPed, bestLag, mean, WD_ORDER, WD_SHORT, events } from '../lib/data';

export default function ChannelDetail() {
  const { id } = useParams();
  const { day } = useDay();
  const c = channelById[id];
  if (!c) return <Navigate to="/channels" replace />;
  const color = CHANNEL_COLORS[id];
  const d = byDate[day], prev = days[d.i - 7];
  const series = days.map((x) => ({ date: x.date, n: x.channels[id].n, pedestrians: x.pedestrians }));
  const sent = days.map((x) => {
    const s = x.channels[id], t = s.n;
    return { date: x.date, Positive: +(s.pos / t * 100).toFixed(1), Neutral: +(s.neu / t * 100).toFixed(1), Negative: +(s.neg / t * 100).toFixed(1) };
  });
  const wd = WD_ORDER.map((w) => ({ wd: WD_SHORT[w], avg: Math.round(mean(days.filter((x) => x.dow === w).map((x) => x.channels[id].n))) }));
  const lag = bestLag(id);
  const tot = days.reduce((s, x) => s + x.channels[id].n, 0);
  const markers = events.filter((e) => !['school', 'unibreak', 'sales'].includes(e.id));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: color }} /><span className="text-sm text-mute">Channel deep dive</span><Badge kind="sim" /></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <KPI label="Mentions on selected day" value={fmt(d.channels[id].n)} delta={prev ? d.channels[id].n / prev.channels[id].n - 1 : null} deltaLabel="vs. last week" spark={series.slice(Math.max(0, d.i - 13), d.i + 1).map((x) => x.n)} color={color} dashed badge={<Badge kind="sim" />} />
        <KPI label="Mentions, full period" value={fmt(tot)} sub={`Ø ${fmt(tot / days.length)} per day`} />
        <KPI label="Correlation with pedestrians" value={fmt(corrWithPed(id), 2)} sub="Pearson r, same day" />
        <KPI label="Strongest lead" value={`${lag.lag} days`} sub={`r = ${fmt(lag.r, 2)} when mentions lead visits`} />
      </div>

      <Card title="Daily mentions vs. pedestrians" badge={<Badge kind="mixed" />}>
        <LegendTop items={[{ label: `${c.label} mentions (simulated)`, color, dashed: true }, { label: 'Pedestrians (real)', color: COLORS.ped }, { label: 'Event', color: COLORS.evt, dashed: true }]} />
        <div className="h-72">
          <ResponsiveContainer>
            <LineChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="date" tickFormatter={fmtShort} {...axisProps} minTickGap={28} />
              <YAxis yAxisId="l" {...axisProps} width={44} label={{ value: 'Mentions', angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: color }, dx: 6 }} />
              <YAxis yAxisId="r" orientation="right" {...axisProps} width={44} tickFormatter={(v) => `${Math.round(v / 1000)}k`} label={{ value: 'Pedestrians', angle: 90, position: 'insideRight', style: { fontSize: 11, fill: COLORS.ped } }} />
              {markers.map((e) => <ReferenceLine key={e.id} yAxisId="l" x={e.start} stroke={COLORS.evt} strokeDasharray="4 4" />)}
              <ReferenceLine yAxisId="l" x={day} stroke="#111827" />
              <Tooltip content={<Tip />} />
              <Line yAxisId="l" dataKey="n" name="Mentions" stroke={color} strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
              <Line yAxisId="r" dataKey="pedestrians" name="Pedestrians" stroke={COLORS.ped} strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card title="Sentiment over time" badge={<Badge kind="sim" />}>
          <LegendTop items={[{ label: 'Positive', color: COLORS.up, area: true }, { label: 'Neutral', color: '#D1D5DB', area: true }, { label: 'Negative', color: COLORS.down, area: true }]} />
          <div className="h-64">
            <ResponsiveContainer>
              <AreaChart data={sent} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="date" tickFormatter={fmtShort} {...axisProps} minTickGap={28} />
                <YAxis {...axisProps} width={40} domain={[0, 100]} unit="%" />
                <Tooltip content={<Tip valueFmt={(v) => `${fmt(v, 1)}%`} />} />
                <Area dataKey="Positive" stackId="1" stroke={COLORS.up} fill={COLORS.up} fillOpacity={0.35} strokeDasharray="4 3" isAnimationActive={false} />
                <Area dataKey="Neutral" stackId="1" stroke="#9CA3AF" fill="#D1D5DB" fillOpacity={0.5} strokeDasharray="4 3" isAnimationActive={false} />
                <Area dataKey="Negative" stackId="1" stroke={COLORS.down} fill={COLORS.down} fillOpacity={0.3} strokeDasharray="4 3" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title="Weekday pattern" badge={<Badge kind="sim" />}>
          <div className="h-[280px]">
            <ResponsiveContainer>
              <BarChart data={wd} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="wd" {...axisProps} />
                <YAxis {...axisProps} width={44} label={{ value: 'Ø mentions', angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: '#6B7280' }, dx: 6 }} />
                <Tooltip content={<Tip labelFmt={(l) => l} />} cursor={{ fill: '#F3F4F6' }} />
                <Bar dataKey="avg" name="Average mentions" fill={color} fillOpacity={0.85} radius={[4, 4, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card title="Top topics" badge={<Badge kind="sim" />}>
          <div className="flex flex-wrap gap-2">
            {c.topics.map((t, i) => (
              <span key={t} className="rounded-full border border-line bg-page px-3 py-1 text-sm text-ink">{t}<span className="ml-2 text-xs text-mute tnum">{Math.round(32 / (i + 1.4))}%</span></span>
            ))}
          </div>
        </Card>
        <Card title={id === 'news' ? 'Example headlines' : 'Example posts'} badge={<Badge kind="sim" />} className="xl:col-span-2">
          <ul className="divide-y divide-line">
            {c.samples.map((s) => <li key={s} className="py-2.5 text-sm text-ink">{s}</li>)}
          </ul>
          <p className="mt-3 text-xs text-mute">Written for this demo. Not real posts or articles.</p>
        </Card>
      </div>
    </div>
  );
}
