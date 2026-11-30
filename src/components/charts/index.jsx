import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ComposedChart, Area, Line, Bar, BarChart, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Brush, Cell,
  ScatterChart, Scatter, ZAxis, LabelList,
} from 'recharts';
import { MapContainer, TileLayer, CircleMarker, Tooltip as LTooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { CalendarDays } from 'lucide-react';
import { days, byDate, events, eventsOn, mean, fmt, fmtK, fmtPct, fmtDate, fmtShort, WD_ORDER, WD_SHORT, WEEKDAYS, CHANNEL_COLORS, channels, lagCorr, corr, eventImpact, weatherKind, LOCATION } from '../../lib/data';
import { useApp } from '../../lib/state';
import { TooltipCard, WeatherIcon, LegendRow, axisProps } from '../blocks';
import { ToggleGroup, ToggleChip, Tabs, TabsList, TabsTrigger, HoverCard, Tip, cn } from '../ui';

const MARKER_EVENTS = events.filter((e) => !['school', 'unibreak', 'sales'].includes(e.id));
const avg = (k) => mean(days.map((d) => d[k]));
const MEANS = { pedestrians: avg('pedestrians'), mentions: avg('mentions'), trends: avg('trends') };

export const SERIES = {
  pedestrians: { label: 'Pedestrians', color: 'var(--ped)', source: 'real' },
  mentions: { label: 'Mentions', color: 'var(--men)', source: 'sim', dashed: true },
  trends: { label: 'Google Trends', color: 'var(--trend)', source: 'real' },
};

// ---------------------------------------------------------------------------- main chart
export function MainChart({ data = days, height = 320, defaultOn = [], showToggles = true, brush = true }) {
  const { day, setDay, sel } = useApp();
  const [on, setOn] = useState(defaultOn);
  const [mode, setMode] = useState('index');
  const [win, setWin] = useState({ start: 0, end: data.length - 1 });
  const idx = mode === 'index';
  const rows = useMemo(() => data.map((d, i) => {
    const prev = byDate[d.date] && days[byDate[d.date].i - 7];
    return {
      date: d.date, i,
      pedestrians: idx ? (d.pedestrians / MEANS.pedestrians) * 100 : d.pedestrians,
      mentions: idx ? (d.mentions / MEANS.mentions) * 100 : d.mentions,
      trends: idx ? (d.trends / MEANS.trends) * 100 : d.trends,
      precip: d.precip, _raw: d, _wow: prev ? d.pedestrians / prev.pedestrians - 1 : null,
    };
  }), [data, idx]);
  const showEvents = on.includes('events'), showWeather = on.includes('weather');
  const lines = ['mentions', 'trends'].filter((k) => on.includes(k));
  const visible = rows.slice(win.start, win.end + 1);
  const visEvents = showEvents ? MARKER_EVENTS.filter((e) => visible.some((r) => r.date === e.start)) : [];

  const Tipc = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    const r = payload[0].payload, d = r._raw, ev = eventsOn(label).filter((e) => !['school', 'unibreak'].includes(e.id));
    const val = (k) => (idx ? `${fmt(r[k])} idx` : k === 'trends' ? `${fmt(d.trends)} / 100` : fmtK(d[k]));
    return (
      <TooltipCard title={fmtDate(label, { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
        rows={[{ k: 'pedestrians' }, ...lines.map((k) => ({ k }))].map(({ k }) => ({ label: SERIES[k].label, color: SERIES[k].color, value: val(k) }))}>
        {r._wow != null && <div className="mt-1 flex justify-between text-mute"><span>Pedestrians vs. last week</span><span className={cn('font-medium tnum', r._wow >= 0 ? 'text-up' : 'text-down')}>{fmtPct(r._wow, 1)}</span></div>}
        <div className="mt-1.5 flex items-center gap-1.5 border-t border-line pt-1.5 text-mute"><WeatherIcon kind={weatherKind(d)} size={13} />{fmt(d.temp, 1)} °C · {fmt(d.precip, 1)} mm · {fmt(d.sun, 1)} h sun</div>
        {ev.length > 0 && <div className="mt-1 font-medium text-[#8A6212] dark:text-evt">{ev.map((e) => e.name).join(', ')}</div>}
      </TooltipCard>
    );
  };

  const LEFT = 48, RIGHT = 12;
  return (
    <div>
      {showToggles && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <ToggleGroup type="multiple" value={on} onValueChange={setOn} aria-label="Add series">
            <ToggleChip value="mentions" color="var(--men)">Mentions</ToggleChip>
            <ToggleChip value="trends" color="var(--trend)">Google Trends</ToggleChip>
            <ToggleChip value="weather" color="#7FA7D9">Weather</ToggleChip>
            <ToggleChip value="events" color="var(--evt)">Events</ToggleChip>
          </ToggleGroup>
          <Tabs value={mode} onValueChange={setMode}>
            <TabsList><TabsTrigger value="index">Index</TabsTrigger><TabsTrigger value="absolute">Absolute</TabsTrigger></TabsList>
          </Tabs>
        </div>
      )}
      <LegendRow items={[
        { label: `Pedestrians${idx ? ' (index, Ø = 100)' : ''}`, color: 'var(--ped)', area: false },
        ...lines.map((k) => ({ label: `${SERIES[k].label}${SERIES[k].source === 'sim' ? ' (simulated)' : ''}`, color: SERIES[k].color, dashed: SERIES[k].dashed })),
        ...(showWeather ? [{ label: 'Precipitation (mm)', color: '#9DBBE3', area: true }] : []),
        ...(showEvents ? [{ label: 'Event', color: 'var(--evt)', dashed: true }] : []),
      ]} />
      <div className="relative mt-3" style={{ height }}>
        <ResponsiveContainer>
          <ComposedChart data={rows} syncId="time" margin={{ top: 8, right: RIGHT, bottom: 0, left: 0 }}
            onClick={(e) => e?.activeLabel && setDay(e.activeLabel)} className="cursor-crosshair">
            <defs>
              <linearGradient id="pedFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--ped)" stopOpacity={0.2} /><stop offset="100%" stopColor="var(--ped)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="date" tickFormatter={fmtShort} {...axisProps} minTickGap={32} />
            <YAxis yAxisId="l" width={LEFT} {...axisProps} tickFormatter={(v) => (idx ? fmt(v) : fmtK(v))}
              label={{ value: idx ? 'Index (Ø = 100)' : 'Pedestrians / day', angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: 'var(--axis)' }, dx: 2, dy: 50 }} />
            <YAxis yAxisId="men" hide domain={[0, 'auto']} />
            <YAxis yAxisId="tr" hide domain={[0, 100]} />
            <YAxis yAxisId="mm" hide domain={[0, (m) => Math.max(10, m * 3)]} />
            {showWeather && <Bar yAxisId="mm" dataKey="precip" name="Precipitation" fill="#9DBBE3" fillOpacity={0.55} barSize={4} isAnimationActive={false} />}
            {sel.from !== sel.to && <ReferenceLine yAxisId="l" x={sel.from} stroke="var(--axis)" strokeDasharray="2 3" />}
            <ReferenceLine yAxisId="l" x={day} stroke="var(--axis)" strokeWidth={1.5} />
            {visEvents.map((e) => <ReferenceLine key={e.id} yAxisId="l" x={e.start} stroke="var(--evt)" strokeDasharray="4 4" strokeWidth={1.5} />)}
            <Area yAxisId="l" dataKey="pedestrians" name="Pedestrians" stroke="var(--ped)" strokeWidth={2} fill="url(#pedFill)" isAnimationActive={false}
              activeDot={{ r: 4, strokeWidth: 2, stroke: 'rgb(var(--card))' }} />
              {lines.map((k) => (
                <Line key={k} yAxisId={idx ? 'l' : k === 'mentions' ? 'men' : 'tr'} dataKey={k} name={SERIES[k].label} stroke={SERIES[k].color}
                  strokeWidth={1.5} dot={false} strokeDasharray={SERIES[k].dashed ? '5 4' : undefined} animationDuration={300} />
              ))}
            <Tooltip content={<Tipc />} cursor={{ stroke: 'var(--axis)', strokeWidth: 1, strokeDasharray: '3 3' }} />
            {brush && <Brush dataKey="date" height={24} stroke="var(--axis)" fill="rgb(var(--card))" travellerWidth={8} tickFormatter={fmtShort}
              startIndex={win.start} endIndex={win.end} onChange={(r) => setWin({ start: r.startIndex, end: r.endIndex })} />}
          </ComposedChart>
        </ResponsiveContainer>
        {/* event markers with hover cards, aligned to the plot area */}
        {showEvents && (
          <div className="pointer-events-none absolute top-1" style={{ left: LEFT, right: RIGHT, height: 14 }}>
            {visEvents.map((e) => {
              const i = visible.findIndex((r) => r.date === e.start);
              const pct = visible.length > 1 ? (i / (visible.length - 1)) * 100 : 50;
              const imp = eventImpact(e);
              return (
                <HoverCard key={e.id} trigger={
                  <button type="button" aria-label={e.name} className="pointer-events-auto absolute -translate-x-1/2 h-3.5 w-3.5 rounded-full border-2 border-card bg-evt shadow-sm hover:scale-125 transition-transform" style={{ left: `${pct}%` }} />
                }>
                  <div className="flex items-center gap-2 text-xs text-mute"><CalendarDays size={13} className="text-evt" />{e.type}</div>
                  <div className="mt-1 font-medium">{e.name}</div>
                  <div className="text-xs text-mute">{e.start === e.end ? fmtDate(e.start) : `${fmtDate(e.start)} – ${fmtDate(e.end)}`}</div>
                  {imp && <div className="mt-2 text-xs">Pedestrians on {fmtShort(e.start)}: <span className={cn('font-medium tnum', imp.diff >= 0 ? 'text-up' : 'text-down')}>{fmtPct(imp.diff)}</span> vs. average {WEEKDAYS[imp.dow]}</div>}
                  <p className="mt-2 text-xs text-mute">{e.desc}</p>
                </HoverCard>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------- calendar heatmap
export function CalendarHeatmap() {
  const { day, sel, setDay } = useApp();
  const first = days[0], pad = (first.dow + 6) % 7;
  const cells = [...Array(pad).fill(null), ...days];
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  const max = Math.max(...days.map((d) => d.pedestrians));
  return (
    <div className="overflow-x-auto">
      <div className="inline-flex gap-3">
        <div className="grid grid-rows-7 gap-1.5 pt-5 text-[10px] text-mute">{WD_ORDER.map((w) => <div key={w} className="h-6 leading-6">{WD_SHORT[w]}</div>)}</div>
        <div>
          <div className="flex gap-1.5 h-5 text-[10px] text-mute">
            {weeks.map((w, i) => { const d = w.find(Boolean); const show = d && (i === 0 || +d.date.slice(8) <= 7); return <div key={i} className="w-6 whitespace-nowrap">{show ? fmtDate(d.date, { month: 'short' }) : ''}</div>; })}
          </div>
          <div className="flex gap-1.5">
            {weeks.map((w, wi) => (
              <div key={wi} className="grid grid-rows-7 gap-1.5">
                {Array.from({ length: 7 }, (_, r) => {
                  const d = w[r];
                  if (!d) return <div key={r} className="h-6 w-6" />;
                  const t = d.pedestrians / max, inSel = d.date >= sel.from && d.date <= sel.to;
                  return (
                    <Tip key={r} content={<span><span className="font-medium">{fmtDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' })}</span> · <span className="tnum">{fmt(d.pedestrians)}</span> pedestrians</span>}>
                      <button type="button" onClick={() => setDay(d.date)} aria-label={`${fmtDate(d.date)}: ${fmt(d.pedestrians)} pedestrians`}
                        className={cn('h-6 w-6 rounded-[3px] transition-transform hover:scale-125', d.date === day ? 'ring-2 ring-ink ring-offset-1 ring-offset-card' : inSel && 'ring-1 ring-mute')}
                        style={{ background: `color-mix(in srgb, var(--ped) ${Math.round(8 + t * 92)}%, rgb(var(--soft)))` }} />
                    </Tip>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 text-[11px] text-mute">Fewer
        {[0.1, 0.3, 0.55, 0.8, 1].map((t) => <span key={t} className="h-3 w-3 rounded-[3px]" style={{ background: `color-mix(in srgb, var(--ped) ${Math.round(8 + t * 92)}%, rgb(var(--soft)))` }} />)}
        More pedestrians</div>
    </div>
  );
}

// ---------------------------------------------------------------------------- hour heatmap
export function HourHeatmap({ list = days }) {
  const hours = Array.from({ length: 16 }, (_, i) => i + 7);
  const rows = WD_ORDER.map((w) => {
    const l = list.filter((d) => d.dow === w);
    return { w, vals: hours.map((h) => (l.length ? mean(l.map((d) => d.hourly[h])) : null)) };
  });
  const max = Math.max(...rows.flatMap((r) => r.vals.filter((v) => v != null)));
  return (
    <div className="overflow-x-auto">
      <table className="text-[11px] tnum border-separate border-spacing-1">
        <thead><tr><th />{hours.map((h) => <th key={h} className="w-11 font-normal text-mute">{h}:00</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.w}>
              <td className="pr-2 text-mute">{WD_SHORT[r.w]}</td>
              {r.vals.map((v, i) => {
                const t = v == null ? 0 : v / max;
                return (
                  <td key={i} className="p-0">
                    <Tip content={v == null ? 'No data' : <span>{WEEKDAYS[r.w]}, {hours[i]}:00–{hours[i] + 1}:00 · Ø <span className="tnum font-medium">{fmt(v)}</span> pedestrians</span>}>
                      <div tabIndex={0} className="grid h-8 w-11 place-items-center rounded-md transition-transform hover:scale-110"
                        style={{ background: `color-mix(in srgb, var(--ped) ${Math.round(6 + t * 94)}%, rgb(var(--soft)))`, color: t > 0.55 ? '#fff' : 'rgb(var(--ink))' }}>
                        {v == null ? '' : fmtK(Math.round(v))}
                      </div>
                    </Tip>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------------------------- channel share bars
export function ShareBars({ totals }) {
  const nav = useNavigate();
  const sum = Object.values(totals).reduce((s, x) => s + x, 0) || 1;
  const rows = channels.map((c) => ({ ...c, n: totals[c.id], p: totals[c.id] / sum })).sort((a, b) => b.n - a.n);
  const maxP = rows[0]?.p || 1;
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.id}>
          <button type="button" onClick={() => nav(`/channels/${r.id}`)} className="group grid w-full grid-cols-[110px_1fr_48px] items-center gap-3 text-left" aria-label={`${r.label}: ${(r.p * 100).toFixed(1)}%`}>
            <span className="truncate text-[13px] text-ink group-hover:underline">{r.label}</span>
            <Tip content={<span>{r.label}: <span className="tnum font-medium">{fmt(r.n)}</span> mentions (simulated)</span>}>
              <span className="relative h-2.5 rounded-full bg-soft">
                <motion.span initial={{ width: 0 }} animate={{ width: `${(r.p / maxP) * 100}%` }} transition={{ duration: 0.4 }}
                  className="absolute inset-y-0 left-0 rounded-full" style={{ background: CHANNEL_COLORS[r.id] }} />
              </span>
            </Tip>
            <span className="text-right text-xs font-medium text-ink tnum">{(r.p * 100).toFixed(1)}%</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------- weekday bars
export function WeekdayBars({ value = (d) => d.pedestrians, color = 'var(--ped)', height = 220, name = 'Ø pedestrians' }) {
  const { day } = useApp();
  const sdow = byDate[day].dow;
  const data = WD_ORDER.map((w) => ({ wd: WD_SHORT[w], w, v: mean(days.filter((d) => d.dow === w).map(value)) }));
  return (
    <div style={{ height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 18, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="wd" {...axisProps} />
          <YAxis {...axisProps} width={44} tickFormatter={fmtK} />
          <Tooltip content={({ active, payload }) => active && payload?.length ? <TooltipCard title={`${WEEKDAYS[payload[0].payload.w]}${payload[0].payload.w === sdow ? ' (selected day)' : ''}`} rows={[{ label: name, color, value: fmtK(payload[0].value) }]} /> : null} cursor={{ fill: 'rgb(var(--soft))' }} />
          <Bar dataKey="v" radius={[4, 4, 0, 0]} barSize={26} isAnimationActive={false}>
            {data.map((d) => <Cell key={d.w} fill={color} fillOpacity={d.w === sdow ? 1 : 0.35} />)}
            <LabelList dataKey="v" position="top" content={({ x, y, width, index }) => data[index].w === sdow ? <text x={x + width / 2} y={y - 5} textAnchor="middle" fontSize={10} fill="var(--axis)">selected</text> : null} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ---------------------------------------------------------------------------- lag bars
export function LagBars({ id, color = 'var(--trend)', height = 220 }) {
  const data = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({ k, r: lagCorr(id, k) }));
  const best = data.reduce((a, b) => (b.r > a.r ? b : a));
  return (
    <div style={{ height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 22, right: 4, left: 0, bottom: 14 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="k" {...axisProps} tickFormatter={(k) => `${k}d`} label={{ value: 'Days that online activity leads footfall', position: 'insideBottom', offset: -10, style: { fontSize: 11, fill: 'var(--axis)' } }} />
          <YAxis {...axisProps} width={36} domain={[(m) => Math.min(0, m), 1]} tickFormatter={(v) => v.toFixed(1)} />
          <ReferenceLine y={0} stroke="var(--axis)" />
          <Tooltip content={({ active, payload }) => active && payload?.length ? <TooltipCard title={`Lead of ${payload[0].payload.k} days`} rows={[{ label: 'Correlation r', color, value: fmt(payload[0].value, 2) }]} /> : null} cursor={{ fill: 'rgb(var(--soft))' }} />
          <Bar dataKey="r" radius={[4, 4, 0, 0]} barSize={22} isAnimationActive={false}>
            {data.map((d) => <Cell key={d.k} fill={color} fillOpacity={d.k === best.k ? 1 : 0.3} />)}
            <LabelList dataKey="r" position="top" content={({ x, y, width, index }) => data[index].k === best.k ? <text x={x + width / 2} y={y - 6} textAnchor="middle" fontSize={11} fontWeight={600} fill="rgb(var(--ink))">r = {fmt(best.r, 2)}</text> : null} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ---------------------------------------------------------------------------- scatter
export function ScatterTrend({ height = 300 }) {
  const { setDay } = useApp();
  const pts = days.map((d) => ({ x: d.trends, y: d.pedestrians, date: d.date, rainy: d.rainy }));
  const r = corr(pts.map((p) => p.x), pts.map((p) => p.y));
  const mx = mean(pts.map((p) => p.x)), my = mean(pts.map((p) => p.y));
  const b = pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0) / pts.reduce((s, p) => s + (p.x - mx) ** 2, 0);
  const xs = [Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.x))];
  const Tipc = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const p = payload[0].payload;
    return <TooltipCard title={fmtDate(p.date, { weekday: 'short', day: 'numeric', month: 'short' })} rows={[{ label: 'Pedestrians', color: 'var(--ped)', value: fmt(p.y) }, { label: 'Search interest', color: 'var(--trend)', value: `${p.x} / 100` }, { label: p.rainy ? 'Rainy day' : 'Dry day', value: '' }]} />;
  };
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_160px]">
      <div style={{ height }}>
        <ResponsiveContainer>
          <ScatterChart margin={{ top: 8, right: 8, bottom: 16, left: 0 }}>
            <CartesianGrid />
            <XAxis type="number" dataKey="x" name="Search interest" domain={['dataMin - 2', 'dataMax + 2']} {...axisProps} label={{ value: 'Google search interest (0–100)', position: 'insideBottom', offset: -10, style: { fontSize: 11, fill: 'var(--axis)' } }} />
            <YAxis type="number" dataKey="y" name="Pedestrians" {...axisProps} width={44} tickFormatter={fmtK} />
            <ZAxis range={[44, 44]} />
            <Tooltip content={<Tipc />} cursor={{ strokeDasharray: '3 3' }} />
            <ReferenceLine segment={[{ x: xs[0], y: my + b * (xs[0] - mx) }, { x: xs[1], y: my + b * (xs[1] - mx) }]} stroke="var(--axis)" strokeDasharray="5 4" strokeWidth={1.5} />
            <Scatter name="Dry day" data={pts.filter((p) => !p.rainy)} fill="var(--ped)" fillOpacity={0.75} onClick={(p) => setDay(p.date)} className="cursor-pointer" />
            <Scatter name="Rainy day" data={pts.filter((p) => p.rainy)} fill="var(--men)" fillOpacity={0.75} onClick={(p) => setDay(p.date)} className="cursor-pointer" />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-col justify-center gap-4">
        <div><div className="text-xs text-mute">Correlation r</div><div className="text-[40px] font-semibold leading-none tnum">{fmt(r, 2)}</div><div className="mt-1 text-xs text-mute">{Math.abs(r) < 0.3 ? 'weak' : Math.abs(r) < 0.6 ? 'moderate' : 'strong'} relationship, {days.length} days</div></div>
        <LegendRow items={[{ label: 'Dry day', color: 'var(--ped)', area: true }, { label: 'Rainy day (≥1 mm)', color: 'var(--men)', area: true }, { label: 'Trend line', color: 'var(--axis)', dashed: true }]} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------- small line for recommendation cards
export function MiniLine({ data, color, height = 56, dashed }) {
  return (
    <div style={{ height }} aria-hidden>
      <ResponsiveContainer>
        <ComposedChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
          <YAxis hide domain={['dataMin', 'dataMax']} />
          <Area dataKey="v" stroke={color} fill={color} fillOpacity={0.12} strokeWidth={1.5} dot={false} isAnimationActive={false} strokeDasharray={dashed ? '4 3' : undefined} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
export function MiniBars({ data, color, height = 56 }) {
  return (
    <div style={{ height }} aria-hidden>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
          <XAxis dataKey="k" hide /><YAxis hide domain={[0, 'dataMax']} />
          <Bar dataKey="v" radius={[3, 3, 0, 0]} isAnimationActive={false}>{data.map((d, i) => <Cell key={i} fill={color} fillOpacity={d.hl ? 1 : 0.35} />)}</Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ---------------------------------------------------------------------------- location map
// offline map: vector drawing from OpenStreetMap data (scripts/build-map.mjs), no network needed
import MAP from '../../data/map-vector.json';
function StaticMap({ height }) {
  const z = 720, { x, y } = MAP.marker;
  return (
    <div className="relative overflow-hidden rounded-md border border-line" style={{ height, background: 'rgb(var(--soft))' }}>
      <svg viewBox={`${x - z / 2} ${y - z / 2} ${z} ${z}`} preserveAspectRatio="xMidYMid slice" className="h-full w-full" role="img" aria-label={`Map: counting point ${LOCATION.name}`}>
        <path d={MAP.water} fill="#C9DCEB" />
        <path d={MAP.buildings} fill="rgb(var(--line))" stroke="rgb(var(--page))" strokeWidth={0.6} />
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={MAP.foot} stroke="rgb(var(--mute))" strokeOpacity={0.35} strokeWidth={1} strokeDasharray="2 2" />
          <path d={MAP.minor} stroke="rgb(var(--page))" strokeWidth={6} />
          <path d={MAP.minor} stroke="rgb(var(--mute))" strokeOpacity={0.25} strokeWidth={6} />
          <path d={MAP.major} stroke="rgb(var(--page))" strokeWidth={9} />
          <path d={MAP.major} stroke="rgb(var(--mute))" strokeOpacity={0.35} strokeWidth={9} />
          <path d={MAP.focus} stroke="var(--ped)" strokeWidth={7} />
        </g>
        {MAP.labels.map((l) => (
          <text key={l.name} x={l.x} y={l.y} transform={`rotate(${l.angle} ${l.x} ${l.y})`} textAnchor="middle" dy={-7}
            fontSize={l.focus ? 15 : 11} fontWeight={l.focus ? 600 : 400} fill={l.focus ? 'var(--ped)' : 'rgb(var(--mute))'}
            stroke="rgb(var(--page))" strokeWidth={3} paintOrder="stroke">{l.name}</text>
        ))}
        <circle cx={x} cy={y} r={13} fill="var(--ped)" fillOpacity={0.2} />
        <circle cx={x} cy={y} r={7} fill="var(--ped)" stroke="#fff" strokeWidth={2.5} />
      </svg>
      <span className="absolute bottom-1 right-1 rounded bg-card/85 px-1.5 text-[10px] text-mute">© OpenStreetMap contributors</span>
    </div>
  );
}

export function LocationMap({ height = 220 }) {
  // desktop app: always the stored map (works the same with and without internet)
  const [offline, setOffline] = useState(() => typeof window !== 'undefined' && (!!window.desktop?.isDesktop || !navigator.onLine));
  useEffect(() => {
    const on = () => setOffline(false), off = () => setOffline(true);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  if (offline) return <StaticMap height={height} />;
  return (
    <div className="overflow-hidden rounded-lg border border-line" style={{ height }}>
      <MapContainer center={[LOCATION.lat, LOCATION.lng]} zoom={15} scrollWheelZoom={false} attributionControl style={{ height: '100%', width: '100%' }}>
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" className="mp-tiles" eventHandlers={{ tileerror: () => setOffline(true) }}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' />
        <CircleMarker center={[LOCATION.lat, LOCATION.lng]} radius={9} pathOptions={{ color: '#fff', weight: 2, fillColor: '#0E7C86', fillOpacity: 1 }}>
          <LTooltip direction="top" offset={[0, -8]}>Counting point: {LOCATION.name}</LTooltip>
        </CircleMarker>
      </MapContainer>
    </div>
  );
}
