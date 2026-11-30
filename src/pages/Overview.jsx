import { CalendarDays, MapPin, Sparkles } from 'lucide-react';
import { useApp } from '../lib/state';
import { Card, CardContent } from '../components/ui';
import { KpiCard, Panel, EmptyState, WeatherIcon } from '../components/blocks';
import { MainChart, CalendarHeatmap, ShareBars, LocationMap } from '../components/charts';
import { byDate, days, events, addDays, fmt, fmtK, fmtPct, fmtDate, weekdayAvgAll, WEEKDAYS, eventsOn, weatherKind, LOCATION, mean } from '../lib/data';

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
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-5">
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-mute"><Sparkles size={15} className="text-men" />Key takeaways · {single ? fmtDate(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : `${fmtDate(app.sel.from)} – ${fmtDate(app.sel.to)}`}</div>
          <ul className="space-y-1.5 text-[15px] text-ink">
            {takeaways(app).map((t) => <li key={t} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ped" />{t}</li>)}
          </ul>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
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
          sub={<span className="flex items-center gap-1.5"><WeatherIcon kind={weatherKind(lastDay)} />{fmt(agg.precip, 1)} mm · {fmt(agg.sun, 1)} h sun{!single && ` · ${agg.rainyDays} rainy days`}</span>}
          spark={spark('temp')} color="#8A94A6" source="real" to="/insights" />
      </div>

      <Panel title="Pedestrians over time" source="real" right={<span className="hidden text-xs text-mute sm:block">Click a day to select it · drag the handles below to zoom</span>}>
        <MainChart height={320} />
      </Panel>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel title="Daily footfall calendar" source="real" className="xl:col-span-2" right={<span className="text-xs text-mute">Click a day to select it</span>}>
          <CalendarHeatmap />
        </Panel>
        <Panel title={single ? 'Share of mentions by channel' : 'Share of mentions by channel (period)'} source="sim">
          <ShareBars totals={agg.channels} />
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel title={single ? 'Events on this day (± 3 days)' : 'Events in this period (± 3 days)'} className="xl:col-span-2">
          {near.length === 0 ? <EmptyState icon={CalendarDays}>No events on this day or in the 3 days before and after.</EmptyState> : (
            <ul className="divide-y divide-line">
              {near.map((e) => {
                const on = !(e.end < app.sel.from || e.start > day);
                return (
                  <li key={e.id} className="flex items-start gap-3 py-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-evt" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-medium">{e.name}{on && <span className="rounded-full bg-[#FBF2DC] px-2 py-0.5 text-[11px] font-medium text-[#7A560F] dark:bg-[#3A2D0E] dark:text-[#F0CD7A]">In selection</span>}</div>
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
          <p className="mt-3 flex items-start gap-2 text-xs text-mute"><MapPin size={14} className="mt-0.5 shrink-0 text-ped" />{LOCATION.desc}. Ø {fmtK(mean(days.map((d) => d.pedestrians)))} passages per day.</p>
        </Panel>
      </div>
    </div>
  );
}
