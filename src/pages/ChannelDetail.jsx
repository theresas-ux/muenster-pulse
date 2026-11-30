import { useParams, Navigate } from 'react-router-dom';
import { ComposedChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { useApp } from '../lib/state';
import { KpiCard, Panel, ChartTip, LegendRow, WhatThisMeans, axisProps } from '../components/blocks';
import { WeekdayBars, LagBars } from '../components/charts';
import { channelById, days, byDate, CHANNEL_COLORS, fmt, fmtK, fmtShort, corrWithPed, bestLag, events } from '../lib/data';

export default function ChannelDetail() {
  const { id } = useParams();
  const { day, setDay, agg, prev, prevLabel, compare, single } = useApp();
  const c = channelById[id];
  if (!c) return <Navigate to="/channels" replace />;
  const color = CHANNEL_COLORS[id];
  const end = byDate[day];
  const series = days.map((x) => ({ date: x.date, n: x.channels[id].n, pedestrians: x.pedestrians }));
  const sent = days.map((x) => { const s = x.channels[id]; return { date: x.date, Positive: (s.pos / s.n) * 100, Neutral: (s.neu / s.n) * 100, Negative: (s.neg / s.n) * 100 }; });
  const lag = bestLag(id), r = corrWithPed(id);
  const tot = days.reduce((s, x) => s + x.channels[id].n, 0);
  const markers = events.filter((e) => !['school', 'unibreak', 'sales'].includes(e.id));
  const strength = r > 0.7 ? 'closely' : r > 0.4 ? 'partly' : 'hardly';

  return (
    <div className="space-y-16">
      <WhatThisMeans>{c.label} {strength} follows footfall (r = {fmt(r, 2)}). {lag.lag > 0 ? `Mentions peak about ${lag.lag} day${lag.lag > 1 ? 's' : ''} before visits, so this channel can serve as an early signal.` : 'It reacts on the same day as visits, so it mirrors rather than predicts footfall.'} All values are simulated.</WhatThisMeans>
      <div className="grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={single ? 'Mentions on selected day' : 'Mentions in selection'} value={agg.channels[id]} format={(v) => fmt(Math.round(v))} source="sim"
          info={`Simulated number of posts, articles or reviews on ${c.label} that mention Münster.`}
          delta={compare && prev ? agg.channels[id] / prev.channels[id] - 1 : null} deltaLabel={prevLabel}
          spark={series.slice(Math.max(0, end.i - 13), end.i + 1).map((x) => x.n)} color={color} dashed />
        <KpiCard label="Mentions, full period" value={tot} format={(v) => fmt(Math.round(v))} sub={`Ø ${fmt(tot / days.length)} per day`} info="Sum of simulated mentions over all days in the data set." />
        <KpiCard label="Correlation with pedestrians" value={r} format={(v) => fmt(v, 2)} sub="Pearson r, same day" info="How closely daily mentions move with daily pedestrian counts. 1 = perfectly together, 0 = no relation." />
        <KpiCard label="Strongest lead" value={lag.lag} format={(v) => `${Math.round(v)} days`} sub={`r = ${fmt(lag.r, 2)} when mentions lead visits`} info="Number of days by which mentions run ahead of footfall at the highest correlation (0–7 days tested)." />
      </div>

      <Panel title="Daily mentions vs. pedestrians" source="mixed" right={<span className="text-xs text-mute">Click to select a day</span>}>
        <LegendRow items={[{ label: `${c.label} mentions (simulated)`, color, dashed: true }, { label: 'Pedestrians (real)', color: 'var(--ped)' }, { label: 'Event', color: 'var(--evt)', dashed: true }]} />
        <div className="mt-3 h-72">
          <ResponsiveContainer>
            <ComposedChart data={series} syncId="time" margin={{ top: 8, right: 8, left: 0, bottom: 0 }} onClick={(e) => e?.activeLabel && setDay(e.activeLabel)}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="date" tickFormatter={fmtShort} {...axisProps} minTickGap={32} />
              <YAxis yAxisId="l" {...axisProps} width={44} tickFormatter={fmtK} />
              <YAxis yAxisId="r" orientation="right" {...axisProps} width={44} tickFormatter={fmtK} />
              {markers.map((e) => <ReferenceLine key={e.id} yAxisId="l" x={e.start} stroke="var(--evt)" strokeDasharray="4 4" />)}
              <ReferenceLine yAxisId="l" x={day} stroke="var(--axis)" strokeWidth={1.5} />
              <Tooltip content={<ChartTip />} cursor={{ stroke: 'var(--axis)', strokeDasharray: '3 3' }} />
              <Line yAxisId="l" dataKey="n" name="Mentions" stroke={color} strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
              <Line yAxisId="r" dataKey="pedestrians" name="Pedestrians" stroke="var(--ped)" strokeWidth={2} dot={false} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-x-16 gap-y-16 xl:grid-cols-2">
        <Panel title="Sentiment over time" source="sim">
          <LegendRow items={[{ label: 'Positive', color: '#16A34A', area: true }, { label: 'Neutral', color: '#9CA3AF', area: true }, { label: 'Negative', color: '#DC2626', area: true }]} />
          <div className="mt-3 h-60">
            <ResponsiveContainer>
              <AreaChart data={sent} syncId="time" margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="date" tickFormatter={fmtShort} {...axisProps} minTickGap={32} />
                <YAxis {...axisProps} width={40} domain={[0, 100]} unit="%" />
                <Tooltip content={<ChartTip valueFmt={(v) => `${fmt(v, 1)}%`} />} cursor={{ stroke: 'var(--axis)', strokeDasharray: '3 3' }} />
                <Area dataKey="Positive" stackId="1" stroke="#16A34A" fill="#16A34A" fillOpacity={0.3} strokeDasharray="4 3" isAnimationActive={false} />
                <Area dataKey="Neutral" stackId="1" stroke="#9CA3AF" fill="#9CA3AF" fillOpacity={0.25} strokeDasharray="4 3" isAnimationActive={false} />
                <Area dataKey="Negative" stackId="1" stroke="#DC2626" fill="#DC2626" fillOpacity={0.3} strokeDasharray="4 3" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Weekday pattern" source="sim" right={<span className="text-xs text-mute">Selected weekday highlighted</span>}>
          <WeekdayBars value={(d) => d.channels[id].n} color={color} name="Ø mentions" height={260} />
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-x-16 gap-y-16 xl:grid-cols-3">
        <Panel title="Lead over footfall (0–7 days)" source="mixed"><LagBars id={id} color={color} height={220} /></Panel>
        <Panel title="Top topics" source="sim">
          <div className="flex flex-wrap gap-2">
            {c.topics.map((t, i) => <span key={t} className="rounded-full border border-line bg-soft px-3 py-1 text-sm">{t}<span className="ml-2 text-xs text-mute tnum">{Math.round(32 / (i + 1.4))}%</span></span>)}
          </div>
        </Panel>
        <Panel title={id === 'news' ? 'Example headlines' : 'Example posts'} source="sim">
          <ul className="divide-y divide-line">{c.samples.map((s) => <li key={s} className="py-2 text-sm">{s}</li>)}</ul>
          <p className="mt-2 text-xs text-mute">Written for this demo. Not real posts or articles.</p>
        </Panel>
      </div>
    </div>
  );
}
