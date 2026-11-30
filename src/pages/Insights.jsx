import { useState } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList, ReferenceLine } from 'recharts';
import { useApp } from '../lib/state';
import { TooltipCard, LegendRow, axisProps } from '../components/blocks';
import { CalendarPicker } from '../components/pickers';
import { events, days, dates, fmt, fmtK, fmtDate, fmtShort, WEEKDAYS, WD_SHORT, CHANNEL_COLORS, mean } from '../lib/data';
import { weekdayStats, rainStats, eventStats, channelMatch, leadStats, hourStats, unusualDays, matchLabel } from '../lib/analysis';

const XMAS = events.find((e) => e.id === 'xmas'), LECT = events.find((e) => e.id === 'lectures');
const PRESETS = [
  { id: 'full', label: 'Full period', range: () => [dates[0], dates.at(-1)] },
  { id: '30', label: 'Last 30 days', range: () => [dates.at(-30), dates.at(-1)] },
  { id: '14', label: 'Last 14 days', range: () => [dates.at(-14), dates.at(-1)] },
  ...(XMAS ? [{ id: 'adv', label: 'Christmas market season', range: () => [XMAS.start, XMAS.end] }] : []),
  ...(LECT ? [{ id: 'jan', label: 'After the holidays', range: () => [LECT.start, dates.at(-1)] }] : []),
];
const pct = (v, d = 0) => (v == null || !Number.isFinite(v) ? '–' : `${fmt(Math.abs(v * 100), d)}%`);
const moreLess = (v) => (v >= 0 ? 'more' : 'fewer');

function Section({ n, question, children, takeaway }) {
  return (
    <section className="border-t border-line pt-6">
      <div className="mb-6 flex items-baseline gap-4"><span className="text-[13px] text-mute">{String(n).padStart(2, '0')}</span><h2 className="display text-[30px] sm:text-[36px]">{question}</h2></div>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">{children}</div>
        <aside className="self-start border-l-2 border-ink pl-5">
          <div className="mb-2 text-[13px] text-mute">Key takeaway</div>
          <div className="space-y-3 text-[17px] leading-snug tracking-[-0.01em]">{takeaway}</div>
        </aside>
      </div>
    </section>
  );
}
const Big = ({ label, value, sub }) => (
  <div className="border-t border-line pt-3">
    <div className="text-sm text-mute">{label}</div>
    <div className="display mt-2 text-[44px] tnum">{value}</div>
    {sub && <div className="mt-1 text-sm text-mute">{sub}</div>}
  </div>
);
const TooFew = () => <p className="py-6 text-sm text-mute">Select a longer period (at least 7 days) for this analysis.</p>;

export default function Insights() {
  const { setDay } = useApp();
  const [sel, setSel] = useState({ from: dates[0], to: dates.at(-1) });
  const list = days.filter((d) => d.date >= sel.from && d.date <= sel.to);
  const enough = list.length >= 7;
  const wd = weekdayStats(list), rain = rainStats(list), ev = eventStats(list), match = channelMatch(list), lead = leadStats(list), hrs = hourStats(list), odd = unusualDays(list);
  const wdData = wd.rows.map((r) => ({ name: WD_SHORT[r.dow], dow: r.dow, v: r.avg }));
  const hourData = hrs.avg.map((v, h) => ({ h, v })).filter((x) => x.h >= 7 && x.h <= 22);
  const avgP = mean(list.map((d) => d.pedestrians)), avgT = mean(list.map((d) => d.trends));
  const trendLine = list.map((d) => ({ date: d.date, p: (d.pedestrians / avgP) * 100, t: (d.trends / avgT) * 100 }));
  const topCh = match.filter((m) => m.score != null);
  const label = sel.from === dates[0] && sel.to === dates.at(-1) ? 'the full period' : `${fmtDate(sel.from, { day: 'numeric', month: 'short' })} – ${fmtDate(sel.to, { day: 'numeric', month: 'short' })}`;

  return (
    <div className="space-y-16">
      <div className="sticky top-0 z-10 -mx-5 flex flex-wrap items-center gap-3 border-b border-line bg-page/90 px-5 py-3 backdrop-blur sm:-mx-10 sm:px-10">
        <span className="text-sm text-mute">Period</span>
        <CalendarPicker mode="range" value={sel} onChange={setSel} presets={PRESETS} ariaLabel="Select period for insights" />
        <span className="text-sm text-mute">{list.length} days · all charts and takeaways below update with this period</span>
      </div>

      <Section n={1} question="Which days are busiest?" takeaway={wd.best && wd.worst ? <>
        <p><strong className="font-medium">{WEEKDAYS[wd.best.dow]}</strong> is the busiest day with about {fmtK(wd.best.avg)} pedestrians.</p>
        <p>{WEEKDAYS[wd.worst.dow]} is the quietest shopping day ({fmtK(wd.worst.avg)}), {pct(1 - wd.worst.avg / wd.best.avg)} fewer than {WEEKDAYS[wd.best.dow]}.</p>
        <p className="text-mute">Sundays are low because shops are closed.</p></> : <p>Not enough days selected.</p>}>
        <div className="h-72">
          <ResponsiveContainer>
            <BarChart data={wdData} margin={{ top: 24, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} /><XAxis dataKey="name" {...axisProps} /><YAxis {...axisProps} width={44} tickFormatter={fmtK} />
              <Tooltip cursor={{ fill: 'rgb(var(--soft))' }} content={({ active, payload }) => active && payload?.length ? <TooltipCard title={WEEKDAYS[payload[0].payload.dow]} rows={[{ label: 'Average pedestrians', color: 'var(--ped)', value: fmt(payload[0].value) }]} /> : null} />
              <Bar dataKey="v" radius={[3, 3, 0, 0]} barSize={36} isAnimationActive={false}>
                {wdData.map((d) => <Cell key={d.dow} fill="var(--ped)" fillOpacity={d.dow === wd.best?.dow ? 1 : d.dow === wd.worst?.dow ? 0.55 : 0.3} />)}
                <LabelList dataKey="v" position="top" formatter={(v) => (v ? fmtK(v) : '')} style={{ fontSize: 12, fill: 'rgb(var(--ink))' }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-sm text-mute">Average pedestrians per weekday in {label}. Public holidays left out.</p>
      </Section>

      <Section n={2} question="When during the day is it busiest?" takeaway={<>
        <p>The busiest hour is <strong className="font-medium">{hrs.peak}:00–{hrs.peak + 1}:00</strong>.</p>
        <p>{pct(hrs.afternoon)} of all pedestrians pass between 12:00 and 18:00.</p>
        {hrs.satPeak != null && hrs.wkPeak != null && <p className="text-mute">Weekdays peak at {hrs.wkPeak}:00, Saturdays at {hrs.satPeak}:00.</p>}</>}>
        <div className="h-64">
          <ResponsiveContainer>
            <BarChart data={hourData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} /><XAxis dataKey="h" {...axisProps} tickFormatter={(h) => `${h}:00`} interval={1} /><YAxis {...axisProps} width={40} tickFormatter={fmtK} />
              <Tooltip cursor={{ fill: 'rgb(var(--soft))' }} content={({ active, payload }) => active && payload?.length ? <TooltipCard title={`${payload[0].payload.h}:00–${payload[0].payload.h + 1}:00`} rows={[{ label: 'Average pedestrians', color: 'var(--ped)', value: fmt(payload[0].value) }]} /> : null} />
              <Bar dataKey="v" radius={[3, 3, 0, 0]} isAnimationActive={false}>{hourData.map((d) => <Cell key={d.h} fill="var(--ped)" fillOpacity={d.h === hrs.peak ? 1 : 0.3} />)}</Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-sm text-mute">Average pedestrians per hour, 7:00–23:00.</p>
      </Section>

      <Section n={3} question="Does bad weather keep people away?" takeaway={rain.effect != null ? <>
        <p>On rainy days, <strong className="font-medium">{pct(rain.effect)} {moreLess(rain.effect)}</strong> people come to Ludgeristraße than on dry days, comparing the same weekdays.</p>
        {rain.bins[0].n > 0 && rain.bins[0].idx != null && <p>Frosty days (below 0 °C) reach {fmt(rain.bins[0].idx * 100)}% of a normal day.</p>}
        <p className="text-mute">Based on {rain.nWet} rainy and {rain.nDry} dry days.</p></> : <p>This period has no {rain.nWet ? 'dry' : 'rainy'} days to compare.</p>}>
        <div className="grid grid-cols-2 gap-8">
          <Big label="Dry day, average" value={rain.dryAvg ? fmtK(rain.dryAvg) : '–'} sub={`${rain.nDry} days`} />
          <Big label="Rainy day (≥ 1 mm), average" value={rain.wetAvg ? fmtK(rain.wetAvg) : '–'} sub={`${rain.nWet} days`} />
        </div>
        <div className="mt-8 text-sm text-mute">Footfall compared with a normal day of the same weekday (line = 100%), by temperature</div>
        <div className="mt-3 space-y-3">
          {rain.bins.map((b) => (
            <div key={b.label} className="grid grid-cols-[120px_1fr_70px] items-center gap-3 text-sm">
              <span>{b.label}</span>
              <span className="relative h-2 rounded-full bg-soft">
                {b.idx != null && <span className="absolute inset-y-0 left-0 rounded-full bg-ped" style={{ width: `${Math.min(100, (b.idx / 1.3) * 100)}%` }} />}
                <span className="absolute -top-1 -bottom-1 w-px bg-ink" style={{ left: `${(1 / 1.3) * 100}%` }} />
              </span>
              <span className="text-right tnum">{b.idx != null ? `${fmt(b.idx * 100)}%` : 'no days'}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section n={4} question="Do events bring more people?" takeaway={ev.pedAdj != null && ev.nEv >= 3 ? <>
        <p>On event days (Christmas markets, Black Friday, Advent Sundays) <strong className="font-medium">{pct(ev.pedAdj)} {moreLess(ev.pedAdj)}</strong> people came than on normal days of the same weekday.</p>
        {ev.men != null && <p>Mentions online were {pct(ev.men)} {ev.men >= 0 ? 'higher' : 'lower'} (simulated).</p>}
        <p className="text-mute">Careful: most events fall in the pre-Christmas season, which is busy anyway.</p></> : <p>{ev.nEv < 3 ? `Only ${ev.nEv} event day${ev.nEv === 1 ? '' : 's'} in this period, too few for a reliable comparison.` : 'This period has no normal days to compare.'}</p>}>
        <div className="grid grid-cols-2 gap-8">
          <Big label="Event day, average" value={ev.evAvg ? fmtK(ev.evAvg) : '–'} sub={`${ev.nEv} days`} />
          <Big label="Normal day, average" value={ev.baseAvg ? fmtK(ev.baseAvg) : '–'} sub={`${ev.nBase} days`} />
        </div>
      </Section>

      <Section n={5} question="Which online channels move together with footfall?" takeaway={enough && topCh.length ? <>
        <p><strong className="font-medium">{topCh[0].label}</strong> {matchLabel(topCh[0].r)} (match score {topCh[0].score} of 100).</p>
        <p>{topCh.at(-1).label} {matchLabel(topCh.at(-1).r)} ({topCh.at(-1).score} of 100).</p>
        <p className="text-mute">A high score means: when more people are in the street, this channel is also busier. It does not prove cause and effect. Only Google Trends is real data.</p></> : <TooFew />}>
        {enough ? (
          <div className="space-y-2.5">
            {match.map((m) => (
              <div key={m.id} className="grid grid-cols-[130px_1fr_40px] items-center gap-3 text-sm sm:grid-cols-[150px_1fr_40px_190px]">
                <span className="truncate">{m.label}{m.real ? '' : ' *'}</span>
                <span className="relative h-2 rounded-full bg-soft"><span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${m.score ?? 0}%`, background: m.real ? 'var(--trend)' : CHANNEL_COLORS[m.id] }} /></span>
                <span className="text-right tnum">{m.score ?? '–'}</span>
                <span className="hidden text-mute sm:block">{matchLabel(m.r)}</span>
              </div>
            ))}
            <p className="pt-2 text-xs text-mute">Match score 0–100, based on how closely the daily values rise and fall together. * simulated channel</p>
          </div>
        ) : <TooFew />}
      </Section>

      <Section n={6} question="Do Google searches announce busy days?" takeaway={enough && lead.same != null ? <>
        <p>Search interest and footfall {lead.same >= 0.4 ? 'rise and fall together' : 'only loosely move together'} (score {fmt(Math.max(0, lead.same) * 100)} of 100 on the same day).</p>
        <p>{lead.best.k > 0 && lead.best.r - lead.same > 0.05 && lead.best.r >= 0.4
          ? `Searches tend to rise about ${lead.best.k} days before busy days, so they can be an early signal.`
          : 'Searches do not reliably rise before busy days, so they are not a useful early warning signal.'}</p></> : <TooFew />}>
        {enough ? (
          <>
            <LegendRow items={[{ label: 'Pedestrians', color: 'var(--ped)' }, { label: 'Google search interest', color: 'var(--trend)' }]} />
            <div className="mt-3 h-64">
              <ResponsiveContainer>
                <LineChart data={trendLine} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} onClick={(e) => e?.activeLabel && setDay(e.activeLabel)}>
                  <CartesianGrid vertical={false} /><XAxis dataKey="date" tickFormatter={fmtShort} {...axisProps} minTickGap={32} /><YAxis {...axisProps} width={40} />
                  <ReferenceLine y={100} stroke="var(--axis)" strokeDasharray="3 3" />
                  <Tooltip content={({ active, payload, label: l }) => active && payload?.length ? <TooltipCard title={fmtDate(l, { weekday: 'short', day: 'numeric', month: 'short' })} rows={[{ label: 'Pedestrians', color: 'var(--ped)', value: `${fmt(payload[0].value)}% of average` }, { label: 'Search interest', color: 'var(--trend)', value: `${fmt(payload[1]?.value)}% of average` }]} /> : null} />
                  <Line dataKey="p" stroke="var(--ped)" strokeWidth={2} dot={false} isAnimationActive={false} />
                  <Line dataKey="t" stroke="var(--trend)" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-sm text-mute">Both lines as % of their own average in this period (dashed line = 100%), so they fit on one scale.</p>
          </>
        ) : <TooFew />}
      </Section>

      <Section n={7} question="Which days were unusual?" takeaway={odd.length ? <>
        <p>{odd.length} day{odd.length > 1 ? 's' : ''} stood out clearly from a normal day of the same weekday.</p>
        <p>The biggest outlier was {fmtDate(odd[0].date, { weekday: 'long', day: 'numeric', month: 'short' })}: {pct(odd[0].diff)} {moreLess(odd[0].diff)} pedestrians than usual ({odd[0].why}).</p></> : <p>No day in this period was clearly unusual.</p>}>
        {odd.length ? (
          <ul className="divide-y divide-line border-y border-line">
            {odd.map((d) => (
              <li key={d.date} className="grid grid-cols-[130px_1fr] gap-4 py-3 text-[15px] sm:grid-cols-[150px_120px_1fr]">
                <span>{fmtDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                <span className={`tnum ${d.diff >= 0 ? 'text-up' : 'text-down'}`}>{d.diff >= 0 ? '+' : '−'}{pct(d.diff)} vs. usual</span>
                <span className="col-span-2 text-mute sm:col-span-1">{d.why}</span>
              </li>
            ))}
          </ul>
        ) : <p className="py-6 text-sm text-mute">No unusual days in this period.</p>}
        <p className="mt-2 text-sm text-mute">“Usual” = the average for that weekday in the selected period. Only days that deviate far more than normal fluctuations are listed.</p>
      </Section>
    </div>
  );
}
