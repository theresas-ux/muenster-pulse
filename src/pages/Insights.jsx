import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, ReferenceLine, LabelList } from 'recharts';
import { useApp } from '../lib/state';
import { Panel, TooltipCard, WhatThisMeans, SortTable, axisProps } from '../components/blocks';
import { ScatterTrend, HourHeatmap, WeekdayBars, LagBars } from '../components/charts';
import { Tabs, TabsList, TabsTrigger } from '../components/ui';
import { useState } from 'react';
import { channels, CHANNEL_COLORS, corrWithPed, bestLag, lagCorr, weather, eventEffect, weekdayMean, anomalies, fmt, fmtK, fmtPct, fmtDate, WD_SHORT } from '../lib/data';

const ALL = [{ id: 'trends', label: 'Google Trends', color: 'var(--trend)', real: true }, ...channels.map((c) => ({ ...c, color: CHANNEL_COLORS[c.id] }))];

export default function Insights() {
  const { setDay } = useApp();
  const [lagId, setLagId] = useState('trends');
  const ranking = ALL.map((c) => ({ ...c, r: corrWithPed(c.id) })).sort((a, b) => b.r - a.r);
  const tr = { ...bestLag('trends'), r0: lagCorr('trends', 0) };
  const rain = [{ k: 'Dry days', v: weather.dryAvg, n: weather.nDry, c: 'var(--ped)' }, { k: 'Rainy days (≥1 mm)', v: weather.wetAvg, n: weather.nWet, c: 'var(--men)' }];
  const anomCols = [
    { key: 'date', label: 'Date', sort: (a) => a.date, render: (a) => fmtDate(a.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) },
    { key: 'pedestrians', label: 'Pedestrians', right: true, sort: (a) => a.pedestrians, render: (a) => fmt(a.pedestrians) },
    { key: 'exp', label: 'Expected', right: true, sort: (a) => a.exp, render: (a) => fmt(a.exp) },
    { key: 'dev', label: 'Deviation', right: true, sort: (a) => a.pedestrians / a.exp, render: (a) => <span className={a.z > 0 ? 'text-up' : 'text-down'}>{fmtPct(a.pedestrians / a.exp - 1)}</span> },
    { key: 'z', label: 'z', right: true, sort: (a) => a.z, render: (a) => fmt(a.z, 1) },
    { key: 'explanation', label: 'Possible explanation' },
  ];

  return (
    <div className="space-y-16">
      <WhatThisMeans>Footfall is driven mainly by the weekday, the Christmas season and rain: rainy days bring {fmt(Math.abs(weather.rainEffect * 100))}% fewer pedestrians. Online signals move with visits but do not reliably announce them in advance.</WhatThisMeans>

      <div className="grid grid-cols-1 gap-x-16 gap-y-16 xl:grid-cols-2">
        <Panel title="Correlation with pedestrians, by channel" source="mixed">
          <div className="h-80">
            <ResponsiveContainer>
              <BarChart data={ranking} layout="vertical" margin={{ left: 0, right: 40 }}>
                <CartesianGrid horizontal={false} />
                <XAxis type="number" domain={[0, 1]} {...axisProps} />
                <YAxis type="category" dataKey="label" width={136} {...axisProps} />
                <Tooltip content={({ active, payload }) => active && payload?.length ? <TooltipCard title={payload[0].payload.label} rows={[{ label: 'Correlation r', color: payload[0].payload.color, value: fmt(payload[0].value, 2) }, { label: payload[0].payload.real ? 'Real data' : 'Simulated', value: '' }]} /> : null} cursor={{ fill: 'rgb(var(--soft))' }} />
                <Bar dataKey="r" barSize={14} radius={[0, 4, 4, 0]} isAnimationActive={false}>
                  {ranking.map((c) => <Cell key={c.id} fill={c.color} />)}
                  <LabelList dataKey="r" position="right" formatter={(v) => fmt(v, 2)} style={{ fontSize: 11, fill: 'var(--axis)' }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Lag analysis: does online activity lead visits?" source="mixed"
          right={<select value={lagId} onChange={(e) => setLagId(e.target.value)} className="h-8 rounded-lg border border-line bg-card px-2 text-xs text-ink" aria-label="Channel for lag analysis">{ALL.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>}>
          <div className="mb-3 rounded-lg bg-soft px-4 py-3 text-sm">
            <strong>Finding:</strong> {tr.lag > 0
              ? `Google search interest correlates best with footfall ${tr.lag} days later (r = ${fmt(tr.r, 2)} vs. ${fmt(tr.r0, 2)} on the same day). ${tr.r < 0.4 ? 'The relation is weak, and lags of 6–7 days mostly repeat the weekly rhythm, so there is no reliable lead.' : ''}`
              : `Google search interest does not lead footfall; it is strongest on the same day (r = ${fmt(tr.r0, 2)}).`}
          </div>
          <LagBars id={lagId} color={ALL.find((c) => c.id === lagId).color} height={230} />
        </Panel>
      </div>

      <Panel title="Pedestrians vs. search interest" source="real" right={<span className="text-xs text-mute">Click a dot to select the day</span>}>
        <ScatterTrend height={300} />
      </Panel>

      <div className="grid grid-cols-1 gap-x-16 gap-y-16 xl:grid-cols-3">
        <Panel title="Weather effect" source="real">
          <p className="mb-3 text-sm text-mute">Adjusted for weekday, rainy days have <strong className="text-ink">{fmt(Math.abs(weather.rainEffect * 100))}% {weather.rainEffect < 0 ? 'fewer' : 'more'}</strong> pedestrians than dry days (holidays excluded).</p>
          <div className="h-40">
            <ResponsiveContainer>
              <BarChart data={rain} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} /><XAxis dataKey="k" {...axisProps} /><YAxis {...axisProps} width={40} tickFormatter={fmtK} />
                <Tooltip content={({ active, payload }) => active && payload?.length ? <TooltipCard title={payload[0].payload.k} rows={[{ label: 'Ø pedestrians', color: payload[0].payload.c, value: fmt(payload[0].value) }, { label: 'Days', value: payload[0].payload.n }]} /> : null} cursor={{ fill: 'rgb(var(--soft))' }} />
                <Bar dataKey="v" radius={[4, 4, 0, 0]} barSize={44} isAnimationActive={false}>{rain.map((r) => <Cell key={r.k} fill={r.c} />)}<LabelList dataKey="v" position="top" formatter={fmtK} style={{ fontSize: 11, fill: 'var(--axis)' }} /></Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <SortTable rowKey={(b) => b.label} rows={weather.bins} columns={[
            { key: 'label', label: 'Temperature' },
            { key: 'avg', label: 'Ø pedestrians', right: true, sort: (b) => b.avg, render: (b) => fmt(b.avg) },
            { key: 'idx', label: 'vs. weekday Ø', right: true, sort: (b) => b.idx, render: (b) => `${fmt(b.idx * 100)}%` },
            { key: 'n', label: 'Days', right: true, sort: (b) => b.n },
          ]} />
        </Panel>
        <Panel title="Event effect" source="mixed">
          <p className="mb-3 text-sm text-mute">{eventEffect.nEv} event days (Christmas markets, Black Friday, Advent Sundays) vs. normal days on the same weekday:</p>
          <div className="mb-3 grid grid-cols-2 gap-4">
            <div><div className="text-xs text-mute">Pedestrians</div><div className="text-[28px] font-semibold tnum text-up">{fmtPct(eventEffect.pedUplift)}</div></div>
            <div><div className="text-xs text-mute">Mentions (simulated)</div><div className="text-[28px] font-semibold tnum text-up">{fmtPct(eventEffect.menUplift)}</div></div>
          </div>
          <p className="mb-2 text-xs text-mute">Most event days fall in the pre-Christmas season, so the uplift also contains a seasonal effect.</p>
          <SortTable rowKey={(r) => r.dow} rows={eventEffect.rows.filter((r) => r.nEv && r.nBase)} columns={[
            { key: 'dow', label: 'Day', render: (r) => WD_SHORT[r.dow] },
            { key: 'evPed', label: 'Event', right: true, sort: (r) => r.evPed, render: (r) => fmt(r.evPed) },
            { key: 'basePed', label: 'Normal', right: true, sort: (r) => r.basePed, render: (r) => fmt(r.basePed) },
            { key: 'd', label: 'Δ', right: true, sort: (r) => r.evPed / r.basePed, render: (r) => <span className={r.evPed >= r.basePed ? 'text-up' : 'text-down'}>{fmtPct(r.evPed / r.basePed - 1)}</span> },
          ]} />
        </Panel>
        <Panel title="Weekday pattern of pedestrians" source="real" right={<span className="text-xs text-mute">Selected weekday highlighted</span>}>
          <WeekdayBars height={300} />
          <p className="mt-2 text-xs text-mute">Saturday is {fmt((weekdayMean[6] / weekdayMean[2]) * 100 - 100)}% above Tuesday (holidays excluded).</p>
        </Panel>
      </div>

      <Panel title="Hourly heatmap: weekday × hour (Ø pedestrians)" source="real"><HourHeatmap /></Panel>

      <Panel title="Anomaly days" source="real">
        <p className="pb-3 text-sm text-mute">Days more than 2 standard deviations away from the expected value (weekday average × rain factor). Click a row to select the day.</p>
        <SortTable columns={anomCols} rows={anomalies} rowKey={(a) => a.date} onRowClick={(a) => setDay(a.date)} initial={{ key: 'z', dir: 'asc' }} />
      </Panel>
    </div>
  );
}
