// Combines real raw data (scripts/raw) with simulated channel data and events -> src/data/data.json
// npm run build-data. Footfall comes only from data/raw/Ludgeristrasse.csv.gz. The period is taken from the CSV.
import fs from 'node:fs';
import { aggregateFootfall } from './footfall.mjs';
const raw = (f) => JSON.parse(fs.readFileSync(new URL('./raw/' + f, import.meta.url)));
const csv = await aggregateFootfall();
const foot = csv.days;
if (csv.gaps.length) console.warn('Days without footfall data (excluded):', csv.gaps.join(', '));
const w = raw('weather.json').daily;
const tr = raw('trends.json').default.timelineData;
const rel = raw('related.json').default.rankedList;

let seed = 20251110;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const gauss = () => { let u = 0; while (!u) u = rnd(); const v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

const ALL_EVENTS = [
  { id: 'xmas', name: 'Christmas markets', start: '2025-11-24', end: '2025-12-23', type: 'Christmas market', impact: 0.35, desc: 'Six Christmas markets in the old town (Lamberti, Giebelhüüskes, Aegidii, Kiepenkerl, Überwasser, Rathausinnenhof).' },
  { id: 'blackfriday', name: 'Black Friday', start: '2025-11-28', end: '2025-11-28', type: 'Retail', impact: 0.25, desc: 'Retail promotion day.' },
  { id: 'adv1', name: '1st Advent Sunday', start: '2025-11-30', end: '2025-11-30', type: 'Holiday', impact: 0.1, desc: 'Shops closed, Christmas markets open.' },
  { id: 'adv2', name: '2nd Advent Sunday', start: '2025-12-07', end: '2025-12-07', type: 'Holiday', impact: 0.1, desc: 'Shops closed, Christmas markets open.' },
  { id: 'adv3', name: '3rd Advent Sunday', start: '2025-12-14', end: '2025-12-14', type: 'Holiday', impact: 0.1, desc: 'Shops closed, Christmas markets open.' },
  { id: 'adv4', name: '4th Advent Sunday', start: '2025-12-21', end: '2025-12-21', type: 'Holiday', impact: 0.1, desc: 'Shops closed, Christmas markets open.' },
  { id: 'volkstrauer', name: 'Volkstrauertag (silent day)', start: '2025-11-16', end: '2025-11-16', type: 'Holiday', impact: -0.1, desc: 'Public day of mourning.' },
  { id: 'totensonntag', name: 'Totensonntag (silent day)', start: '2025-11-23', end: '2025-11-23', type: 'Holiday', impact: -0.1, desc: 'Silent holiday, the day before the Christmas markets open.' },
  { id: 'school', name: 'NRW school holidays (Christmas)', start: '2025-12-22', end: '2026-01-06', type: 'School holidays', impact: 0.05, desc: 'Weihnachtsferien NRW 2025/26.' },
  { id: 'unibreak', name: 'University lecture break', start: '2025-12-22', end: '2026-01-06', type: 'University', impact: -0.05, desc: 'Christmas break in the winter semester at the University of Münster. Many students leave the city.' },
  { id: 'lectures', name: 'Lectures resume (University of Münster)', start: '2026-01-07', end: '2026-01-07', type: 'University', impact: 0.05, desc: 'Students return after the Christmas break.' },
  { id: 'xmaseve', name: 'Christmas Eve', start: '2025-12-24', end: '2025-12-24', type: 'Holiday', impact: -0.4, desc: 'Shops close at noon.' },
  { id: 'xmas1', name: 'Christmas Day', start: '2025-12-25', end: '2025-12-25', type: 'Public holiday', impact: -0.7, desc: 'Public holiday, shops closed.' },
  { id: 'xmas2', name: 'Boxing Day', start: '2025-12-26', end: '2025-12-26', type: 'Public holiday', impact: -0.6, desc: 'Public holiday (2. Weihnachtstag), shops closed.' },
  { id: 'nye', name: "New Year's Eve", start: '2025-12-31', end: '2025-12-31', type: 'Holiday', impact: -0.2, desc: 'Shops close early.' },
  { id: 'ny', name: "New Year's Day", start: '2026-01-01', end: '2026-01-01', type: 'Public holiday', impact: -0.7, desc: 'Public holiday, shops closed.' },
  { id: 'sales', name: 'Post-Christmas shopping', start: '2025-12-27', end: '2026-01-03', type: 'Retail', impact: 0.1, desc: 'Gift-card redemption, returns and winter sales.' },
];
const events = ALL_EVENTS.filter((e) => e.end >= csv.from && e.start <= csv.to)
  .map((e) => ({ ...e, start: e.start < csv.from ? csv.from : e.start, end: e.end > csv.to ? csv.to : e.end }));
const notInPeriod = [
  'Send: the autumn Send 2025 ended in October, before the data starts.',
  'Münster Marathon: held in September.',
  'Semester start: winter semester lectures at the University of Münster began on 13 Oct 2025.',
  'Verkaufsoffene Sonntage: no shopping Sunday for the city centre was found in this period.',
];

const dates = Object.keys(foot).sort();
const dow = (d) => new Date(d + 'T12:00:00Z').getUTCDay();
const eventsOn = (d) => events.filter((e) => d >= e.start && d <= e.end);
// id, label, base, weekday factors Sun..Sat, rain sensitivity, event sensitivity, lead days, positive share, negative share
const C = [
  ['news', 'News & online papers', 140, [0.6, 1.1, 1.1, 1.05, 1.05, 1.0, 0.7], 0.0, 0.8, 2, 0.32, 0.18],
  ['instagram', 'Instagram', 520, [1.2, 0.85, 0.85, 0.9, 0.95, 1.1, 1.3], -0.25, 1.3, 0, 0.55, 0.07],
  ['facebook', 'Facebook', 210, [1.05, 1.0, 1.0, 1.0, 1.0, 0.95, 1.0], 0.05, 0.6, 3, 0.4, 0.17],
  ['x', 'X', 160, [0.8, 1.1, 1.1, 1.05, 1.05, 1.0, 0.85], 0.15, 0.5, 1, 0.25, 0.3],
  ['tiktok', 'TikTok', 330, [1.25, 0.8, 0.85, 0.9, 0.95, 1.1, 1.3], -0.2, 1.5, 0, 0.5, 0.1],
  ['youtube', 'YouTube', 45, [1.2, 0.9, 0.9, 0.9, 0.95, 1.0, 1.2], 0.05, 1.0, 1, 0.45, 0.08],
  ['reddit', 'Reddit', 60, [1.0, 1.0, 1.05, 1.05, 1.0, 0.95, 0.95], 0.1, 0.4, 2, 0.3, 0.22],
  ['reviews', 'Review portals', 95, [1.15, 0.85, 0.85, 0.9, 0.95, 1.1, 1.3], -0.3, 1.1, -1, 0.6, 0.15],
];
const pedMean = dates.reduce((s, d) => s + foot[d].total, 0) / dates.length;
const days = dates.map((d) => {
  const wi = w.time.indexOf(d);
  if (wi < 0) throw new Error(`Weather missing for ${d}. Run npm run fetch-real.`);
  const t = tr.find((x) => new Date((+x.time + 7200) * 1000).toISOString().slice(0, 10) === d);
  if (!t) throw new Error(`Google Trends missing for ${d}. Run npm run fetch-real.`);
  return {
    date: d, dow: dow(d), pedestrians: foot[d].total, hourly: foot[d].hourly, trends: t ? t.value[0] : null,
    temp: w.temperature_2m_mean[wi], tmax: w.temperature_2m_max[wi], tmin: w.temperature_2m_min[wi],
    precip: w.precipitation_sum[wi], sun: +(w.sunshine_duration[wi] / 3600).toFixed(1), channels: {},
  };
});
for (const [id, , base, wf, rainS, evS, lead, pos, neg] of C) {
  days.forEach((day, i) => {
    const look = days[Math.min(days.length - 1, Math.max(0, i + lead))];
    const pe = (d) => eventsOn(d).reduce((s, e) => s + Math.max(0, e.impact), 0);
    const ev = pe(look.date) + pe(day.date) * 0.5;
    const rainy = day.precip >= 1 ? 1 : 0;
    const k = ['instagram', 'tiktok', 'reviews'].includes(id) ? 0.5 : 0.15;
    const pedZ = (day.pedestrians / pedMean - 1) * k;
    let v = base * wf[day.dow] * (1 + evS * ev) * (1 + rainS * rainy) * (1 + pedZ) * (1 + 0.1 * gauss());
    v = Math.max(1, Math.round(v));
    const p = Math.min(0.85, Math.max(0.05, pos + 0.08 * ev - 0.06 * rainy + 0.04 * gauss()));
    const n = Math.min(0.5, Math.max(0.02, neg + 0.05 * rainy - 0.03 * ev + 0.03 * gauss()));
    const P = Math.round(v * p), N = Math.round(v * n);
    day.channels[id] = { n: v, pos: P, neg: N, neu: Math.max(0, v - P - N) };
  });
}
const topics = {
  news: ['Christmas market', 'Prinzipalmarkt', 'Preußen Münster', 'University', 'Traffic', 'City council', 'Retail'],
  instagram: ['Christmas market', 'Prinzipalmarkt', 'Lambertikirche', 'Food', 'Lights', 'Aasee', 'Shopping'],
  facebook: ['Christmas market', 'Events', 'Parking', 'Opening hours', 'Local business', 'Preußen Münster'],
  x: ['Preußen Münster', 'Traffic', 'Deutsche Bahn', 'Weather', 'City council', 'Tatort'],
  tiktok: ['Christmas market', 'Food', 'Student life', 'Prinzipalmarkt', 'Mulled wine', 'Outfits'],
  youtube: ['City walk', 'Christmas market', 'Travel vlog', 'Preußen Münster', 'Tatort'],
  reddit: ['University', 'Housing', 'Bike city', 'Recommendations', 'Send', 'Expat life'],
  reviews: ['Christmas market', 'Restaurants', 'Cathedral', 'Prinzipalmarkt', 'Hotels', 'Cafés'],
};
const samples = {
  news: ['Christmas markets open in the old town: six markets, one route', 'Retailers report busy first Advent weekend on Ludgeristraße', 'Rain dampens Saturday shopping in the city centre', 'Students leave for the holidays: quieter weeks for city-centre cafés', 'Prinzipalmarkt lights draw visitors from the Netherlands'],
  instagram: ['Golden hour at Prinzipalmarkt, the arcades never get old', 'Mulled wine count: 3. Christmas market count: 6', 'Rainy Münster, cosy cafés', 'Lambertikirche at night with the market lights'],
  facebook: ['Parking tip for the Christmas markets: use park and ride', 'Opening hours over the holidays: our overview', 'Who else was at the Lamberti market on Saturday?'],
  x: ['Trains to Münster delayed again, half the city is stuck at the main station', 'Preußen Münster matchday, the city centre is full', 'Bikes everywhere, even in the rain. Classic Münster'],
  tiktok: ['POV: you spend a day at the Münster Christmas markets', 'Ranking every mulled wine in Münster', 'Student budget day in Münster'],
  youtube: ['Münster city walk in 4K, December evening', 'Münster Christmas markets 2025: full tour', 'Why Münster is the bike capital of Germany'],
  reddit: ['Best indoor things to do in Münster when it rains?', 'Is the Christmas market worth it on a weekday evening?', 'Where do students hang out over the break?'],
  reviews: ['"Beautiful markets, very crowded on Saturdays" (4/5)', '"Prinzipalmarkt is lovely, prices are high" (4/5)', '"Too crowded, could not move near Lamberti" (3/5)'],
};
const out = {
  generated: new Date().toISOString(), range: { from: dates[0], to: dates.at(-1) }, gaps: csv.gaps,
  source: { file: 'data/raw/Ludgeristrasse.csv.gz', rows: csv.rows, header: csv.header },
  channels: C.map(([id, label]) => ({ id, label, topics: topics[id], samples: samples[id] })),
  events, notInPeriod, days,
  related: {
    top: rel[0].rankedKeyword.slice(0, 15).map((k) => ({ q: k.query, v: k.formattedValue })),
    rising: rel[1].rankedKeyword.slice(0, 15).map((k) => ({ q: k.query, v: k.formattedValue })),
  },
};
fs.writeFileSync(new URL('../src/data/data.json', import.meta.url), JSON.stringify(out));
console.log('days', days.length, 'trends missing', days.filter((d) => d.trends == null).length);
