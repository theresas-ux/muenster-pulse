import { useState } from 'react';
import { Printer } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Tabs, TabsList, TabsTrigger, Popover, PopoverTrigger, PopoverContent, cn } from '../components/ui';
import { CalendarPicker, triggerLight } from '../components/pickers';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { KpiCard, EmptyState, ChartWithTakeaway, TooltipCard, LegendRow, axisProps } from '../components/blocks';
import { MainChart, ShareBars } from '../components/charts';
import { days, weeks, aggregate, events, channels, CHANNEL_COLORS, fmt, fmtK, fmtDate, fmtShort, mean, WEEKDAYS } from '../lib/data';
import { channelMatch, matchLabel, unusualDays, rainStats } from '../lib/analysis';

const pctTxt = (v) => (v == null || !Number.isFinite(v) ? '–' : `${v >= 0 ? '+' : '−'}${fmt(Math.abs(v * 100))}%`);

function MatchBars({ match }) {
  return (
    <div className="space-y-2.5">
      {match.map((m) => (
        <div key={m.id} className="grid grid-cols-[130px_1fr_40px] items-center gap-3 text-sm sm:grid-cols-[150px_1fr_40px_180px]">
          <span className="truncate">{m.label}{m.real ? '' : ' *'}</span>
          <span className="relative h-2 rounded-full bg-soft"><span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${m.score ?? 0}%`, background: m.real ? 'var(--trend)' : CHANNEL_COLORS[m.id] }} /></span>
          <span className="text-right tnum">{m.score ?? '–'}</span>
          <span className="hidden text-mute sm:block">{matchLabel(m.r)}</span>
        </div>
      ))}
      <p className="pt-2 text-xs text-mute">Match score 0–100: how closely the daily values rise and fall with footfall. * simulated channel</p>
    </div>
  );
}

// ---- reporting periods, derived from the data (works automatically when more data is added)
const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const MONTHS = (() => {
  const keys = [...new Set(days.map((d) => d.date.slice(0, 7)))];
  const first = days[0].date.slice(0, 4), last = days.at(-1).date.slice(0, 4);
  const out = [];
  for (let y = +first; y <= +last; y++) for (let m = 1; m <= 12; m++) {
    const key = `${y}-${String(m).padStart(2, '0')}`, l = days.filter((d) => d.date.startsWith(key));
    out.push({ key, y, m, days: l, total: daysIn(y, m), available: keys.includes(key), start: `${key}-01`, end: `${key}-${daysIn(y, m)}`, label: fmtDate(`${key}-15`, { month: 'long', year: 'numeric' }) });
  }
  return out;
})();
const YEARS = [...new Set(days.map((d) => d.date.slice(0, 4)))].map((y) => {
  const l = days.filter((d) => d.date.startsWith(y)), total = (+y % 4 === 0 ? 366 : 365);
  return { key: y, days: l, total, available: l.length >= total * 0.9, start: `${y}-01-01`, end: `${y}-12-31`, label: y };
});
const TYPES = { week: 'Weekly', month: 'Monthly', year: 'Yearly' };

function PeriodGrid({ items, value, onChange, cols = 'grid-cols-3' }) {
  const [open, setOpen] = useState(false);
  const cur = items.find((x) => x.key === value);
  const years = [...new Set(items.map((x) => String(x.y ?? x.key)))];
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><button type="button" className={triggerLight}>{cur?.label}</button></PopoverTrigger>
      <PopoverContent align="start" className="w-[300px] p-3">
        {years.map((y) => (
          <div key={y} className="mb-3 last:mb-0">
            {items[0].m && <div className="mb-2 text-[13px] font-medium">{y}</div>}
            <div className={cn('grid gap-1', cols)}>
              {items.filter((x) => String(x.y ?? x.key) === y).map((x) => (
                <button key={x.key} type="button" disabled={!x.available} onClick={() => { onChange(x.key); setOpen(false); }}
                  title={x.available ? `${x.days.length} of ${x.total} days with data` : 'Not enough data for this period'}
                  className={cn('rounded px-2 py-2 text-[13px] transition-colors', x.key === value ? 'bg-ink text-page' : 'hover:bg-soft', !x.available && 'cursor-not-allowed text-mute/40 line-through hover:bg-transparent')}>
                  {x.m ? fmtDate(`${x.key}-15`, { month: 'short' }) : x.key}
                </button>
              ))}
            </div>
          </div>
        ))}
        <p className="mt-2 text-[11px] text-mute">{items[0].m ? 'Months without data are greyed out.' : 'A yearly report needs data for (almost) the whole year.'}</p>
      </PopoverContent>
    </Popover>
  );
}
import { recommendations, PRIORITY_ORDER } from '../lib/recs';
import { RecCard } from './Recommendations';

export default function Report() {
  const [type, setType] = useState('week');
  const [wk, setWk] = useState(weeks[Math.max(0, weeks.length - 2)].start);
  const [mo, setMo] = useState((MONTHS.filter((m) => m.available).sort((a, b) => b.days.length - a.days.length)[0] ?? MONTHS[0]).key);
  const [yr, setYr] = useState((YEARS.find((y) => y.available) ?? YEARS[0]).key);
  const yearOk = YEARS.some((y) => y.available);
  const list = type === 'week' ? weeks.map((x) => ({ ...x, key: x.start })) : type === 'month' ? MONTHS.filter((m) => m.available) : YEARS;
  const curKey = type === 'week' ? wk : type === 'month' ? mo : yr;
  const i = Math.max(0, list.findIndex((x) => x.key === curKey)), w = list[i], prev = i > 0 && list[i - 1].days.length ? list[i - 1] : null;
  const unit = { week: 'week', month: 'month', year: 'year' }[type];
  const A = aggregate(w.days), P = prev ? aggregate(prev.days) : null;
  const d = (k) => (P ? A[k] / A.n / (P[k] / P.n) - 1 : null);
  const L = w.days;
  const odd = unusualDays(L), rain = rainStats(L), match = channelMatch(L), scored = match.filter((m) => m.score != null);
  const busiest = L.reduce((a, b) => (b.pedestrians > a.pedestrians ? b : a)), quietest = L.reduce((a, b) => (b.pedestrians < a.pedestrians ? b : a));
  const aP = mean(L.map((x) => x.pedestrians)), aM = mean(L.map((x) => x.mentions)), aT = mean(L.map((x) => x.trends));
  const both = L.map((x) => ({ date: x.date, p: (x.pedestrians / aP) * 100, m: (x.mentions / aM) * 100, t: (x.trends / aT) * 100 }));
  const shares = channels.map((c) => ({ ...c, share: A.channels[c.id] / A.mentions, chg: P ? A.channels[c.id] / A.n / (P.channels[c.id] / P.n) - 1 : null })).sort((a, b) => b.share - a.share);
  const mover = P ? [...shares].sort((a, b) => b.chg - a.chg)[0] : null;
  const dP = d('pedestrians'), dM = d('mentions');
  const ev = events.filter((e) => !(e.end < w.start || e.start > w.end));
  const top3 = [...recommendations].sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]).slice(0, 3);
  const exportPdf = async () => {
    if (window.desktop?.exportPdf) {
      const res = await window.desktop.exportPdf();
      if (res?.ok) toast.success('Report exported', { description: res.filePath });
      return;
    }
    const done = () => { toast.success('Report exported', { description: 'Choose "Save as PDF" in the print dialog to keep a copy.' }); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
  };
  return (
    <div className="space-y-16">
      <div className="no-print flex flex-wrap items-center gap-4">
        <Tabs value={type} onValueChange={setType}>
          <TabsList>
            <TabsTrigger value="week">Weekly</TabsTrigger>
            <TabsTrigger value="month">Monthly</TabsTrigger>
            <TabsTrigger value="year" disabled={!yearOk} title={yearOk ? '' : 'Needs data for a full year'} className="disabled:cursor-not-allowed disabled:opacity-40">Yearly</TabsTrigger>
          </TabsList>
        </Tabs>
        {type === 'week' && <CalendarPicker mode="week" value={wk} onChange={setWk} ariaLabel="Choose week" />}
        {type === 'month' && <PeriodGrid items={MONTHS} value={mo} onChange={setMo} />}
        {type === 'year' && <PeriodGrid items={YEARS} value={yr} onChange={setYr} cols="grid-cols-4" />}
        {!yearOk && <span className="text-xs text-mute">Yearly report available once a full year of data exists.</span>}
        <Button onClick={exportPdf} className="ml-auto"><Printer size={16} />Export as PDF</Button>
      </div>
      <header className="border-b border-line pb-4">
        <div className="text-xs font-medium uppercase tracking-wide text-mute">Münster Pulse · {TYPES[type]} report</div>
        <h2 className="display mt-2 text-[40px]">{type === 'week' ? `${fmtDate(w.start, { day: 'numeric', month: 'long' })} – ${fmtDate(w.end, { day: 'numeric', month: 'long', year: 'numeric' })}` : w.label}</h2>
        <p className="mt-1 text-sm text-mute">Pedestrian counts Ludgeristraße, Google Trends and weather: real data. Channel mentions: simulated. {w.days.length < (type === 'week' ? 7 : w.total) && `Partial ${unit}: ${w.days.length} days of data.`}</p>
      </header>
      <div className="grid grid-cols-2 gap-x-10 gap-y-8 xl:grid-cols-4">
        <KpiCard label="Pedestrians (Ø per day)" value={A.pedestrians / A.n} format={(v) => fmt(Math.round(v))} delta={d('pedestrians')} deltaLabel={`vs. previous ${unit}`} source="real" />
        <KpiCard label="Mentions (Ø per day)" value={A.mentions / A.n} format={(v) => fmt(Math.round(v))} delta={d('mentions')} deltaLabel={`vs. previous ${unit}`} source="sim" />
        <KpiCard label="Google search interest (Ø)" value={A.trends} format={(v) => fmt(v, 1)} delta={P ? A.trends / P.trends - 1 : null} deltaLabel={`vs. previous ${unit}`} source="real" />
        <KpiCard label="Weather (Ø)" value={A.temp} format={(v) => fmt(v, 1)} unit="°C" sub={`${fmt(A.precip, 1)} mm · ${A.rainyDays} rainy days · ${fmt(A.sun, 1)} h sun`} source="real" />
      </div>
      <ChartWithTakeaway title="Daily development" source="mixed" takeaway={<>
        <p>Busiest day: <strong className="font-medium">{fmtDate(busiest.date, { weekday: 'long', day: 'numeric', month: 'short' })}</strong> with {fmtK(busiest.pedestrians)} pedestrians. Quietest: {fmtDate(quietest.date, { weekday: 'short', day: 'numeric', month: 'short' })} ({fmtK(quietest.pedestrians)}).</p>
        {dP != null && <p>Footfall per day was {pctTxt(dP)} vs. the previous {unit}; mentions changed {pctTxt(dM)}.</p>}
        {rain.effect != null && <p className="text-mute">Rainy days in this {unit} had {fmt(Math.abs(rain.effect * 100))}% {rain.effect < 0 ? 'fewer' : 'more'} pedestrians than dry days.</p>}
      </>}>
        <MainChart data={L} height={240} defaultOn={['mentions', 'trends', 'events']} brush={false} showToggles={false} />
      </ChartWithTakeaway>

      <ChartWithTakeaway title="Footfall and online attention, side by side" source="mixed" takeaway={L.length >= 7 && scored.length ? <>
        <p>Online attention {scored[0].score >= 70 ? 'moved closely' : scored[0].score >= 40 ? 'partly moved' : 'hardly moved'} with footfall in this {unit}: the best match was <strong className="font-medium">{scored[0].label}</strong> ({scored[0].score} of 100).</p>
        {dP != null && dM != null && <p>{Math.sign(dP) === Math.sign(dM) ? `Footfall and mentions went in the same direction (${pctTxt(dP)} and ${pctTxt(dM)}).` : `Footfall (${pctTxt(dP)}) and mentions (${pctTxt(dM)}) went in opposite directions.`}</p>}
        <p className="text-mute">The key message of Münster Pulse: when the city centre is busy, people also talk and search more about Münster.</p>
      </> : <p>Too few days for this comparison.</p>}>
        <LegendRow items={[{ label: 'Pedestrians', color: 'var(--ped)' }, { label: 'Mentions (simulated)', color: 'var(--men)', dashed: true }, { label: 'Google search interest', color: 'var(--trend)' }]} />
        <div className="mt-3 h-60">
          <ResponsiveContainer>
            <LineChart data={both} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} /><XAxis dataKey="date" tickFormatter={fmtShort} {...axisProps} minTickGap={24} /><YAxis {...axisProps} width={40} />
              <ReferenceLine y={100} stroke="var(--axis)" strokeDasharray="3 3" />
              <Tooltip content={({ active, payload, label }) => active && payload?.length ? <TooltipCard title={fmtDate(label, { weekday: 'short', day: 'numeric', month: 'short' })} rows={payload.map((p) => ({ label: p.name, color: p.stroke, value: `${fmt(p.value)}% of avg.` }))} /> : null} />
              <Line dataKey="p" name="Pedestrians" stroke="var(--ped)" strokeWidth={2} dot={false} isAnimationActive={false} />
              <Line dataKey="m" name="Mentions" stroke="var(--men)" strokeWidth={1.5} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
              <Line dataKey="t" name="Search interest" stroke="var(--trend)" strokeWidth={1.5} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-sm text-mute">Each line as % of its own average in this {unit} (dashed line = 100%), so all three fit on one scale.</p>
      </ChartWithTakeaway>

      <ChartWithTakeaway title="Which channels follow footfall?" source="mixed" takeaway={L.length >= 7 && scored.length ? <>
        <p><strong className="font-medium">{scored[0].label}</strong> {matchLabel(scored[0].r)} ({scored[0].score} of 100).</p>
        <p>{scored.at(-1).label} {matchLabel(scored.at(-1).r)} ({scored.at(-1).score} of 100).</p>
        <p className="text-mute">Channels with a high score are good indicators of city-centre activity. A high score does not prove cause and effect.</p>
      </> : <p>Too few days for this comparison.</p>}>
        {L.length >= 7 ? <MatchBars match={match} /> : <EmptyState>Too few days for this comparison.</EmptyState>}
      </ChartWithTakeaway>

      <ChartWithTakeaway title={`Share of mentions (${unit})`} source="sim" takeaway={<>
        <p><strong className="font-medium">{shares[0].label}</strong> had the largest share of mentions ({fmt(shares[0].share * 100, 1)}%), followed by {shares[1].label} ({fmt(shares[1].share * 100, 1)}%).</p>
        {mover && <p>Strongest growth vs. the previous {unit}: {mover.label} ({pctTxt(mover.chg)} per day).</p>}
      </>}>
        <ShareBars totals={A.channels} />
      </ChartWithTakeaway>

      <ChartWithTakeaway title="Events and unusual days" takeaway={<>
        <p>{ev.length ? `${ev.length} event${ev.length > 1 ? 's' : ''} in this ${unit}, e.g. ${ev[0].name}.` : `No events in this ${unit}.`}</p>
        <p>{odd.length ? `${odd.length} unusual day${odd.length > 1 ? 's' : ''}: the biggest was ${fmtDate(odd[0].date, { weekday: 'short', day: 'numeric', month: 'short' })} (${pctTxt(odd[0].diff)} vs. a normal ${WEEKDAYS[odd[0].dow]}, ${odd[0].why}).` : 'No day stood out clearly from a normal day of the same weekday.'}</p>
      </>}>
        <div className="mb-1 text-xs text-mute">Events</div>
        {ev.length ? <ul className="mb-6 divide-y divide-line border-y border-line">{ev.map((e) => <li key={e.id} className="flex gap-4 py-2 text-sm"><span className="w-28 shrink-0 text-mute tnum">{e.start === e.end ? fmtDate(e.start, { day: 'numeric', month: 'short' }) : `from ${fmtDate(e.start, { day: 'numeric', month: 'short' })}`}</span>{e.name}</li>)}</ul> : <EmptyState>No events in this {unit}.</EmptyState>}
        <div className="mb-1 text-xs text-mute">Unusual days (compared with a normal day of the same weekday)</div>
        {odd.length ? <ul className="divide-y divide-line border-y border-line">{odd.map((o) => <li key={o.date} className="grid grid-cols-[110px_90px_1fr] gap-3 py-2 text-sm"><span>{fmtDate(o.date, { weekday: 'short', day: 'numeric', month: 'short' })}</span><span className={o.diff >= 0 ? 'text-up tnum' : 'text-down tnum'}>{pctTxt(o.diff)}</span><span className="text-mute">{o.why}</span></li>)}</ul> : <EmptyState>No unusual days in this {unit}.</EmptyState>}
      </ChartWithTakeaway>
      <section className="print-break">
        <h3 className="mb-4 text-sm font-medium text-mute">Top 3 recommendations</h3>
        <div className="grid grid-cols-1 gap-x-16 gap-y-16 xl:grid-cols-3">{top3.map((r) => <RecCard key={r.id} r={r} compact />)}</div>
      </section>
    </div>
  );
}
