// Analyses for an arbitrary list of days (used by the Insights page with its date filter).
import { mean, std, corr, isHoliday, eventsOn, channels, WEEKDAYS, WD_ORDER, fmt } from './data';

const ped = (d) => d.pedestrians;
const series = (list, id) => list.map((d) => (id === 'trends' ? d.trends : d.channels[id].n));

export function weekdayStats(list) {
  const normal = list.filter((d) => !isHoliday(d.date));
  const rows = WD_ORDER.map((w) => { const l = normal.filter((d) => d.dow === w); return { dow: w, avg: l.length ? mean(l.map(ped)) : null, n: l.length }; });
  const valid = rows.filter((r) => r.avg != null);
  const best = valid.reduce((a, b) => (b.avg > a.avg ? b : a), valid[0]);
  const worst = valid.filter((r) => r.dow !== 0).reduce((a, b) => (b.avg < a.avg ? b : a), valid.find((r) => r.dow !== 0) ?? valid[0]);
  return { rows, best, worst, means: Object.fromEntries(rows.map((r) => [r.dow, r.avg])) };
}

// footfall relative to the normal level of that weekday within the selection
export function weekdayIndex(list) {
  const { means } = weekdayStats(list);
  return (d) => (means[d.dow] ? d.pedestrians / means[d.dow] : null);
}

export function rainStats(list) {
  const idx = weekdayIndex(list);
  const normal = list.filter((d) => !isHoliday(d.date) && idx(d) != null);
  const dry = normal.filter((d) => !d.rainy), wet = normal.filter((d) => d.rainy);
  const effect = dry.length && wet.length ? mean(wet.map(idx)) / mean(dry.map(idx)) - 1 : null;
  const bins = [['Below 0 °C', -99, 0], ['0 to 4 °C', 0, 4], ['4 to 8 °C', 4, 8], ['8 °C and warmer', 8, 99]].map(([label, a, b]) => {
    const l = normal.filter((d) => d.temp >= a && d.temp < b);
    return { label, idx: l.length ? mean(l.map(idx)) : null, n: l.length };
  });
  return { effect, nDry: dry.length, nWet: wet.length, dryAvg: dry.length ? mean(dry.map(ped)) : null, wetAvg: wet.length ? mean(wet.map(ped)) : null, bins };
}

const EV_EXCL = ['school', 'unibreak', 'sales'];
export function eventStats(list) {
  const idx = weekdayIndex(list);
  const isEv = (d) => eventsOn(d.date).some((e) => !EV_EXCL.includes(e.id) && e.impact > 0);
  const ev = list.filter((d) => isEv(d) && idx(d) != null), base = list.filter((d) => !isEv(d) && !isHoliday(d.date) && idx(d) != null);
  const mentions = (l) => mean(l.map((d) => d.mentions));
  return {
    nEv: ev.length, nBase: base.length,
    ped: ev.length && base.length ? mean(ev.map(ped)) / mean(base.map(ped)) - 1 : null,
    pedAdj: ev.length && base.length ? mean(ev.map(idx)) / mean(base.map(idx)) - 1 : null,
    men: ev.length && base.length ? mentions(ev) / mentions(base) - 1 : null,
    evAvg: ev.length ? mean(ev.map(ped)) : null, baseAvg: base.length ? mean(base.map(ped)) : null,
  };
}

export const matchLabel = (r) => (r == null || !Number.isFinite(r) ? 'not enough data' : r >= 0.7 ? 'moves closely with footfall' : r >= 0.4 ? 'partly moves with footfall' : r >= 0.15 ? 'is hardly related to footfall' : 'shows no relation to footfall');
export function channelMatch(list) {
  const p = list.map(ped);
  return [{ id: 'trends', label: 'Google Trends', real: true }, ...channels].map((c) => {
    const r = list.length >= 7 ? corr(series(list, c.id), p) : null;
    return { ...c, r, score: r == null ? null : Math.max(0, Math.round(r * 100)) };
  }).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
}

export function leadStats(list, id = 'trends') {
  const s = series(list, id), p = list.map(ped);
  const rows = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({ k, r: list.length - k >= 7 ? corr(s.slice(0, s.length - k), p.slice(k)) : null }));
  const valid = rows.filter((r) => r.r != null);
  const best = valid.reduce((a, b) => (b.r > a.r ? b : a), valid[0] ?? { k: 0, r: null });
  return { rows, best, same: rows[0].r };
}

export function hourStats(list) {
  const hours = Array.from({ length: 24 }, (_, h) => h);
  const avg = hours.map((h) => mean(list.map((d) => d.hourly[h])));
  const peak = avg.indexOf(Math.max(...avg));
  const sat = list.filter((d) => d.dow === 6), wk = list.filter((d) => d.dow >= 1 && d.dow <= 5);
  const peakOf = (l) => { if (!l.length) return null; const a = hours.map((h) => mean(l.map((d) => d.hourly[h]))); return a.indexOf(Math.max(...a)); };
  const share = (from, to) => avg.slice(from, to).reduce((s, x) => s + x, 0) / avg.reduce((s, x) => s + x, 0);
  return { avg, peak, satPeak: peakOf(sat), wkPeak: peakOf(wk), afternoon: share(12, 18) };
}

export function unusualDays(list) {
  const idx = weekdayIndex(list);
  const valid = list.filter((d) => idx(d) != null);
  const sd = std(valid.map(idx)) || 1;
  return valid.map((d) => ({ ...d, diff: idx(d) - 1, z: (idx(d) - 1) / sd }))
    .filter((d) => Math.abs(d.z) > 2)
    .map((d) => {
      const ev = eventsOn(d.date).filter((e) => !EV_EXCL.includes(e.id));
      const why = ev.length ? ev.map((e) => e.name).join(', ') : d.precip >= 5 ? `heavy rain (${fmt(d.precip, 1)} mm)` : d.temp < 0 ? `frost (${fmt(d.temp, 1)} °C)` : d.diff > 0 ? 'pre-Christmas shopping peak' : 'no known cause';
      return { ...d, why };
    })
    .sort((a, b) => Math.abs(b.z) - Math.abs(a.z));
}

export const wdName = (w) => WEEKDAYS[w];
