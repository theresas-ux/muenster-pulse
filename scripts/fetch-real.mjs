// npm run fetch-real: one-off download of real weather (Open-Meteo) and Google Trends for exactly the CSV period.
// Results are cached in scripts/raw/ and committed, so builds never call external APIs.
import fs from 'node:fs';
import { aggregateFootfall } from './footfall.mjs';

const OUT = new URL('./raw/', import.meta.url);
fs.mkdirSync(OUT, { recursive: true });
const { from, to } = await aggregateFootfall();
console.log(`CSV period: ${from} to ${to}`);

const u = `https://archive-api.open-meteo.com/v1/archive?latitude=51.9625&longitude=7.6256&start_date=${from}&end_date=${to}&daily=temperature_2m_mean,temperature_2m_max,temperature_2m_min,precipitation_sum,sunshine_duration&timezone=Europe%2FBerlin`;
const w = await (await fetch(u)).json();
fs.writeFileSync(new URL('weather.json', OUT), JSON.stringify(w));
console.log('weather days', w.daily?.time?.length);

// Google Trends returns daily values for windows under ~9 months. Longer periods would need overlapping windows.
const days = (new Date(to) - new Date(from)) / 864e5 + 1;
if (days > 260) throw new Error('Period longer than ~9 months: implement stitching of overlapping Trends windows.');
const gt = (await import('google-trends-api')).default;
const opts = { keyword: 'Münster', geo: 'DE', startTime: new Date(from), endTime: new Date(to + 'T23:59:59') };
const t = JSON.parse(await gt.interestOverTime(opts));
fs.writeFileSync(new URL('trends.json', OUT), JSON.stringify(t));
console.log('trends points', t.default.timelineData.length);
const q = JSON.parse(await gt.relatedQueries(opts));
fs.writeFileSync(new URL('related.json', OUT), JSON.stringify(q));
console.log('related queries ok');
