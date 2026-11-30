import raw from '../data/data.json';

export const COLORS = { ped: '#0E7C86', men: '#3B6FD8', evt: '#E0A526', up: '#16A34A', down: '#DC2626', grid: '#EEF0F3', axis: '#6B7280', rain: '#E8EEF8' };
export const CHANNEL_COLORS = {
  news: '#5D6B8A', instagram: '#9A5F78', facebook: '#4E7896', x: '#4B5563',
  tiktok: '#7563A0', youtube: '#A86A52', reddit: '#6F7F45', reviews: '#4E8A66',
};
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const WD_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WD_ORDER = [1, 2, 3, 4, 5, 6, 0];

export const channels = raw.channels;
export const channelById = Object.fromEntries(channels.map((c) => [c.id, c]));
export const events = raw.events;
export const notInPeriod = raw.notInPeriod;
export const related = raw.related;
export const range = raw.range;
export const source = raw.source;
export const gaps = raw.gaps || [];

const HOLIDAY_IDS = ['xmas1', 'xmas2', 'ny', 'xmaseve', 'nye'];
export const days = raw.days.map((d) => {
  const mentions = Object.values(d.channels).reduce((s, c) => s + c.n, 0);
  return { ...d, mentions, rainy: d.precip >= 1 };
});
export const byDate = Object.fromEntries(days.map((d, i) => [d.date, { ...d, i }]));
export const dates = days.map((d) => d.date);
export const eventsOn = (date) => events.filter((e) => date >= e.start && date <= e.end);
export const isHoliday = (date) => eventsOn(date).some((e) => HOLIDAY_IDS.includes(e.id));

// ---------- formatting ----------
export const fmt = (n, d = 0) => (n == null || Number.isNaN(n) ? '–' : n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }));
export const fmtPct = (n, d = 0) => (n == null || !Number.isFinite(n) ? '–' : `${n > 0 ? '+' : ''}${(n * 100).toFixed(d)}%`);
export const parseD = (s) => new Date(s + 'T12:00:00Z');
export const fmtDate = (s, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => parseD(s).toLocaleDateString('en-GB', { timeZone: 'UTC', ...opts });
export const fmtShort = (s) => fmtDate(s, { day: 'numeric', month: 'short' });
export const addDays = (s, n) => { const d = parseD(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// ---------- stats ----------
export const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
export const std = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };
export const corr = (a, b) => {
  const n = Math.min(a.length, b.length); if (n < 3) return NaN;
  const x = a.slice(0, n), y = b.slice(0, n), mx = mean(x), my = mean(y);
  let sxy = 0, sx = 0, sy = 0;
  for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sx += (x[i] - mx) ** 2; sy += (y[i] - my) ** 2; }
  return sxy / Math.sqrt(sx * sy);
};
export const channelSeries = (id) => days.map((d) => (id === 'trends' ? d.trends : id === 'mentions' ? d.mentions : d.channels[id].n));
const ped = days.map((d) => d.pedestrians);

// correlation of channel at t with pedestrians at t+lag (channel leads)
export const lagCorr = (id, lag) => {
  const s = channelSeries(id);
  return corr(s.slice(0, s.length - lag), ped.slice(lag));
};
export const corrWithPed = (id) => lagCorr(id, 0);
export const bestLag = (id) => {
  let best = { lag: 0, r: -2 };
  for (let k = 0; k <= 7; k++) { const r = lagCorr(id, k); if (r > best.r) best = { lag: k, r }; }
  return best;
};

// ---------- expectation model: weekday mean (excl. holidays) x rain factor ----------
const normal = days.filter((d) => !isHoliday(d.date));
export const weekdayMean = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((w) => [w, mean(normal.filter((d) => d.dow === w).map((d) => d.pedestrians))]));
const ratio = (arr) => mean(arr.map((d) => d.pedestrians / weekdayMean[d.dow]));
export const rainFactor = ratio(normal.filter((d) => d.rainy)) / ratio(normal.filter((d) => !d.rainy));
const dryShare = normal.filter((d) => !d.rainy).length / normal.length;
export const expected = (d) => {
  const base = weekdayMean[d.dow] / (dryShare + (1 - dryShare) * rainFactor);
  return d.rainy ? base * rainFactor : base;
};
const resid = days.map((d) => d.pedestrians - expected(d));
export const residStd = std(resid);
export const anomalies = days
  .map((d, i) => ({ ...d, exp: expected(d), z: resid[i] / residStd }))
  .filter((d) => Math.abs(d.z) > 2)
  .map((d) => {
    const ev = eventsOn(d.date).filter((e) => !['school', 'unibreak', 'sales'].includes(e.id));
    const why = [];
    if (ev.length) why.push(ev.map((e) => e.name).join(', '));
    if (d.precip >= 5) why.push(`heavy rain (${fmt(d.precip, 1)} mm)`);
    if (d.temp < 0) why.push(`frost (${fmt(d.temp, 1)} °C)`);
    if (!why.length) why.push(d.z > 0 ? 'No known event (possibly the pre-Christmas shopping peak)' : 'No known cause');
    return { ...d, explanation: why.join('; ') };
  });

// weekday average for the description text
export const weekdayAvgAll = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((w) => [w, mean(days.filter((d) => d.dow === w).map((d) => d.pedestrians))]));

export const describeDay = (date) => {
  const d = byDate[date];
  const wx = d.precip >= 5 ? 'rainy' : d.precip >= 1 ? 'showery' : d.sun >= 3 ? 'sunny' : 'dry';
  const diff = d.pedestrians / weekdayAvgAll[d.dow] - 1;
  const ev = eventsOn(date).filter((e) => !['school', 'unibreak'].includes(e.id));
  const evText = ev.length ? ` Events: ${ev.map((e) => e.name).join(', ')}.` : '';
  return `${WEEKDAYS[d.dow]}, ${wx}, ${fmt(d.temp, 1)} °C. ${fmt(Math.abs(diff * 100))}% ${diff >= 0 ? 'more' : 'fewer'} pedestrians than an average ${WEEKDAYS[d.dow]}.${evText}`;
};

// ---------- weeks ----------
export const weeks = (() => {
  const out = [];
  for (const d of days) {
    const monday = addDays(d.date, -((d.dow + 6) % 7));
    let w = out.find((x) => x.start === monday);
    if (!w) { w = { start: monday, end: addDays(monday, 6), days: [] }; out.push(w); }
    w.days.push(d);
  }
  return out.map((w) => ({ ...w, label: `${fmtShort(w.start)} – ${fmtDate(w.end)}${w.days.length < 7 ? ` (${w.days.length} days)` : ''}` }));
})();

export const aggregate = (list) => {
  const sum = (f) => list.reduce((s, d) => s + f(d), 0);
  const ch = Object.fromEntries(channels.map((c) => [c.id, sum((d) => d.channels[c.id].n)]));
  const sent = ['pos', 'neu', 'neg'].reduce((o, k) => ({ ...o, [k]: sum((d) => Object.values(d.channels).reduce((s, c) => s + c[k], 0)) }), {});
  return {
    pedestrians: sum((d) => d.pedestrians), mentions: sum((d) => d.mentions), trends: mean(list.map((d) => d.trends)),
    temp: mean(list.map((d) => d.temp)), precip: sum((d) => d.precip), sun: sum((d) => d.sun), rainyDays: list.filter((d) => d.rainy).length,
    channels: ch, sentiment: sent, n: list.length,
  };
};

// ---------- forecast: next 7 days ----------
export const forecast = (() => {
  const last = dates.at(-1);
  // seasonal level: ratio of the last 14 normal days vs. their weekday mean
  const recent = normal.filter((d) => d.date > addDays(last, -14));
  const level = mean(recent.map((d) => d.pedestrians / weekdayMean[d.dow]));
  const recent21 = normal.filter((d) => d.date > addDays(last, -21));
  const fStd = std(recent21.map((d) => d.pedestrians - weekdayMean[d.dow] * level));
  const out = [];
  for (let k = 1; k <= 7; k++) {
    const date = addDays(last, k), dow = parseD(date).getUTCDay();
    const v = weekdayMean[dow] * level;
    const band = 1.96 * fStd * Math.sqrt(1 + k / 14);
    out.push({ date, dow, forecast: Math.round(v), lo: Math.max(0, Math.round(v - band)), hi: Math.round(v + band) });
  }
  return { level, std: fStd, points: out };
})();

// ---------- event effect ----------
export const eventEffect = (() => {
  const isEv = (d) => eventsOn(d.date).some((e) => !['school', 'unibreak', 'sales'].includes(e.id) && e.impact > 0);
  const evDays = days.filter(isEv), base = days.filter((d) => !isEv(d) && !isHoliday(d.date));
  const rows = [0, 1, 2, 3, 4, 5, 6].map((w) => {
    const e = evDays.filter((d) => d.dow === w), b = base.filter((d) => d.dow === w);
    return { dow: w, evPed: mean(e.map((d) => d.pedestrians)), basePed: mean(b.map((d) => d.pedestrians)), evMen: mean(e.map((d) => d.mentions)), baseMen: mean(b.map((d) => d.mentions)), nEv: e.length, nBase: b.length };
  });
  const valid = rows.filter((r) => r.nEv && r.nBase);
  const w = (k1, k2) => valid.reduce((s, r) => s + (r[k1] / r[k2] - 1) * r.nEv, 0) / valid.reduce((s, r) => s + r.nEv, 0);
  return { rows, pedUplift: w('evPed', 'basePed'), menUplift: w('evMen', 'baseMen'), nEv: evDays.length };
})();

export const weather = (() => {
  const dry = normal.filter((d) => !d.rainy), wet = normal.filter((d) => d.rainy);
  const bins = [['below 0 °C', -99, 0], ['0–4 °C', 0, 4], ['4–8 °C', 4, 8], ['8 °C and above', 8, 99]].map(([label, a, b]) => {
    const l = normal.filter((d) => d.temp >= a && d.temp < b);
    return { label, avg: mean(l.map((d) => d.pedestrians)), idx: mean(l.map((d) => d.pedestrians / weekdayMean[d.dow])), n: l.length };
  });
  return { dryAvg: mean(dry.map((d) => d.pedestrians)), wetAvg: mean(wet.map((d) => d.pedestrians)), nDry: dry.length, nWet: wet.length, rainEffect: rainFactor - 1, bins };
})();

export const channelStats = () => channels.map((c) => {
  const r = corrWithPed(c.id), b = bestLag(c.id);
  return { ...c, r, bestLag: b.lag, bestR: b.r };
});

// compact number: 12.4k, 1.2M
export const fmtK = (n) => {
  if (n == null || !Number.isFinite(n)) return '–';
  const a = Math.abs(n);
  if (a >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (a >= 1e4) return `${(n / 1e3).toFixed(1)}k`;
  if (a >= 1e3) return `${(n / 1e3).toFixed(2)}k`;
  return fmt(n, Number.isInteger(n) ? 0 : 1);
};
export const LOCATION = { name: 'Ludgeristraße', lat: 51.9606, lng: 7.6283, desc: 'Pedestrian counting sensor on Ludgeristraße near Hötteweg and Prinzipalmarkt, Münster city centre (approximate position)' };
// event effect on pedestrians vs. average of the same weekday (normal days)
export const eventImpact = (e) => {
  const d = byDate[e.start];
  if (!d) return null;
  return { date: e.start, dow: d.dow, diff: d.pedestrians / weekdayMean[d.dow] - 1 };
};
export const weatherKind = (d) => (d.tmax <= 1 && d.precip >= 1 ? 'snow' : d.precip >= 5 ? 'rain' : d.precip >= 1 ? 'showers' : d.sun >= 3 ? 'sun' : 'cloud');
