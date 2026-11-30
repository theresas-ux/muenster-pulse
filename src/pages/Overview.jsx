import { useApp } from '../lib/state';
import { KpiCard, Panel, EmptyState, ChartWithTakeaway } from '../components/blocks';
import { MainChart, CalendarHeatmap, ShareBars, LocationMap } from '../components/charts';
import { weeks, byDate, days, events, addDays, fmt, fmtK, fmtPct, fmtDate, weekdayAvgAll, WEEKDAYS, eventsOn, weatherKind, LOCATION, mean } from '../lib/data';

function footfallTakeaway({ single, day, list, agg }) {
  const wks = weeks.filter((w) => w.days.length === 7).map((w) => ({ ...w, avg: mean(w.days.map((d) => d.pedestrians)) }));
  const peakWeek = wks.reduce((a, b) => (b.avg > a.avg ? b : a)), firstWeek = wks[0], lastWeek = wks.at(-1);
  const peak = days.reduce((a, b) => (b.pedestrians > a.pedestrians ? b : a));
  const all = mean(days.map((d) => d.pedestrians));
  const selAvg = agg.pedestrians / list.length, diff = selAvg / all - 1;
  const selText = single
    ? `The selected day (${fmtDate(day, { day: 'numeric', month: 'short' })}) is ${fmt(Math.abs(diff * 100))}% ${diff >= 0 ? 'above' : 'below'} the period average of ${fmtK(all)}.`
    : `The selected period averages ${fmtK(selAvg)} per day, ${fmt(Math.abs(diff * 100))}% ${diff >= 0 ? 'above' : 'below'} the full-period average.`;
  return { peakWeek, lastWeek, peak, rise: peakWeek.avg / firstWeek.avg - 1, fall: lastWeek.avg / peakWeek.avg - 1, selText };
}

function takeaways({ single, day, list, agg, prev }) {
  const out = [];
  if (single) {
    const d = byDate[day];
    const diff = d.pedestrians / weekdayAvgAll[d.dow] - 1;
    const ev = eventsOn(day).filter((e) => !['school', 'unibreak', 'sales'].includes(e.id));
    const why = ev.length ? `, likely due to ${ev[0].name}` : d.precip >= 5 ? `, likely due to ${fmt(d.precip, 1)} mm rain` : d.precip >= 1 ? ` on a showery day (${fmt(d.precip, 1)} mm)` : d.temp < 0 ? `, on a frosty day (${fmt(d.temp, 1)} °C)` : '';
    out.push(`Footfall was ${fmt(Math.abs(diff * 100))}% ${diff >= 0 ? 'above' : 'below'} a typical ${WEEKDAYS[d.dow]} (${fmt(d.pedestrians)} vs. Ø ${fmt(weekdayAvgAll[d.dow])})${why}.`);
    const peakH = d.hourly.indexOf(Math.max(...d.hourly));
    out.push(`The busiest hour was ${peakH}:00–${peakH + 1}:00 with ${fmt(d.hourly[peakH])} pedestrians (${fmt((d.hourly[peakH] / d.pedestrians) * 100)}% of the day).`);
    const pw = days[byDate[day].i - 7];
    out.push(pw ? `Google search interest was ${d.trends} / 100 (${fmtPct(d.trends / pw.trends - 1)} vs. last week); simulated mentions changed ${fmtPct(d.mentions / pw.mentions - 1)}.` : `Google search interest was ${d.trends} / 100.`);
  } else {
    const busiest = list.reduce((a, b) => (b.pedestrians > a.pedestrians ? b : a));
    const wet = list.filter((d) => d.rainy).length;
    out.push(`${fmt(agg.pedestrians)} pedestrians in ${list.length} days (Ø ${fmt(agg.pedestrians / list.length)} per day)${prev ? `, ${fmtPct(agg.pedestrians / prev.pedestrians - 1)} vs. the previous ${list.length} days` : ''}.`);
    out.push(`The busiest day was ${fmtDate(busiest.date, { weekday: 'long', day: 'numeric', month: 'short' })} with ${fmt(busiest.pedestrians)} pedestrians.`);
    out.push(`${wet} of ${list.length} days had rain (≥1 mm). Average temperature: ${fmt(agg.temp, 1)} °C.`);
  }
  return out;
}

export default function Overview() {
  const app = useApp();
  const { single, day, list, agg, prev, prevLabel, compare } = app;
  const end = byDate[day];
  const spark = (k) => days.slice(Math.max(0, end.i - 13), end.i + 1).map((d) => d[k]);
  const dlt = (a, b) => (compare && prev && b ? a / b - 1 : null);
  const lastDay = list.at(-1);
  const evFrom = addDays(app.sel.from, -3), evTo = addDays(day, 3);
  const near = events.filter((e) => !(e.end < evFrom || e.start > evTo)).sort((a, b) => a.start.localeCompare(b.start));

  return (
    <div className="space-y-20">
      <section>
        <div className="mb-10 flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="display text-[44px]">Key takeaways</h2>
          <span className="text-sm text-mute">{single ? fmtDate(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : `${fmtDate(app.sel.from)} – ${fmtDate(app.sel.to)}`}</span>
        </div>
        <ol className="grid grid-cols-1 gap-10 md:grid-cols-3">
          {takeaways(app).map((t, i) => (
            <li key={t} className="border-t border-ink pt-4 text-[19px] leading-[1.45] tracking-[-0.01em]"><span className="mb-3 block text-[13px] text-mute">0{i + 1}</span>{t}</li>
          ))}
        </ol>
      </section>

      <div className="grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={single ? 'Pedestrians' : 'Pedestrians (total)'} value={agg.pedestrians} format={(v) => fmt(Math.round(v))}
          info="Number of people passing the counting sensor on Ludgeristraße. Each passage in the sensor export is counted once. Source: pedestrian count Ludgeristraße (real data)."
          delta={dlt(agg.pedestrians, prev?.pedestrians)} deltaLabel={prevLabel} spark={spark('pedestrians')} color="var(--ped)" source="real" to="/insights" />
        <KpiCard label={single ? 'Total mentions' : 'Total mentions (sum)'} value={agg.mentions} format={(v) => fmt(Math.round(v))}
          info="Mentions of Münster across news, social media, Reddit and review portals. Simulated demo data that reacts to weekdays, weather and events."
          delta={dlt(agg.mentions, prev?.mentions)} deltaLabel={prevLabel} spark={spark('mentions')} color="var(--men)" dashed source="sim" to="/channels" />
        <KpiCard label="Google search interest" value={agg.trends} format={(v) => fmt(v, single ? 0 : 1)} unit="/ 100"
          info="Google Trends search interest for “Münster” in Germany. 100 = the highest day in the period. Average over the selected days. Real data."
          delta={dlt(agg.trends, prev?.trends)} deltaLabel={prevLabel} spark={spark('trends')} color="var(--trend)" source="real" to="/channels/trends" />
        <KpiCard label="Weather" value={agg.temp} format={(v) => fmt(v, 1)} unit="°C"
          info="Mean daily temperature, precipitation and sunshine in Münster from the Open-Meteo historical weather archive. Real data."
          sub={<span className="text-sm">{fmt(agg.precip, 1)} mm rain · {fmt(agg.sun, 1)} h sun{!single && ` · ${agg.rainyDays} rainy days`}</span>}
          spark={spark('temp')} color="#A0A0A0" source="real" to="/insights" />
      </div>

      <ChartWithTakeaway title="Footfall over time" source="real" right={<span className="hidden text-sm text-mute sm:block">Click a day to select it · drag the handles below to zoom</span>}
        takeaway={(() => { const t = footfallTakeaway(app); return <>
          <p>Footfall peaked in the <strong className="font-medium">week of {fmtDate(t.peakWeek.start, { day: 'numeric', month: 'short' })}</strong> with Ø {fmtK(t.peakWeek.avg)} per day, {fmt(Math.abs(t.rise * 100))}% {t.rise >= 0 ? 'above' : 'below'} the first week.</p>
          <p>After Christmas it dropped back to Ø {fmtK(t.lastWeek.avg)} per day in the last week ({t.fall >= 0 ? '+' : '−'}{fmt(Math.abs(t.fall * 100))}% vs. the peak).</p>
          <p>The busiest single day was {fmtDate(t.peak.date, { weekday: 'short', day: 'numeric', month: 'short' })} ({fmtK(t.peak.pedestrians)}).</p>
          <p className="text-mute">{t.selText}</p>
        </>; })()}>
        <MainChart height={320} />
      </ChartWithTakeaway>

      <div className="grid grid-cols-1 gap-x-16 gap-y-20 xl:grid-cols-3">
        <Panel title="Daily footfall calendar" source="real" className="xl:col-span-2" right={<span className="text-xs text-mute">Click a day to select it</span>}>
          <CalendarHeatmap />
        </Panel>
        <Panel title={single ? 'Share of mentions by channel' : 'Share of mentions by channel (period)'} source="sim">
          <ShareBars totals={agg.channels} />
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-x-16 gap-y-20 xl:grid-cols-3">
        <Panel title={single ? 'Events on this day (± 3 days)' : 'Events in this period (± 3 days)'} className="xl:col-span-2">
          {near.length === 0 ? <EmptyState>No events on this day or in the 3 days before and after.</EmptyState> : (
            <ul className="divide-y divide-line">
              {near.map((e) => {
                const on = !(e.end < app.sel.from || e.start > day);
                return (
                  <li key={e.id} className="flex items-baseline gap-4 py-4">
                    <span className="w-24 shrink-0 text-sm text-mute tnum">{e.start === e.end ? fmtDate(e.start, { day: 'numeric', month: 'short' }) : `from ${fmtDate(e.start, { day: 'numeric', month: 'short' })}`}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[17px] tracking-[-0.01em]">{e.name}{on && <span className="rounded-md border border-evt px-2 py-0.5 text-[11px] text-[#8A6212] dark:text-evt">In selection</span>}</div>
                      <div className="text-xs text-mute">{e.start === e.end ? fmtDate(e.start) : `${fmtDate(e.start)} – ${fmtDate(e.end)}`} · {e.type} · {e.desc}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
        <Panel title="Measurement location" source="real">
          <LocationMap height={200} />
          <p className="mt-4 text-sm text-mute">{LOCATION.desc}. Ø {fmtK(mean(days.map((d) => d.pedestrians)))} passages per day.</p>
        </Panel>
      </div>
    </div>
  );
}
