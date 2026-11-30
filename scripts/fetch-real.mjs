// One-off: aggregates the sensor CSV and fetches real weather + Google Trends. Writes scripts/raw/*.json
import fs from 'node:fs'; import readline from 'node:readline';
const OUT = new URL('./raw/', import.meta.url); fs.mkdirSync(OUT, { recursive: true });
const csv = process.argv[2] || '../04 Ludgeristr..csv';
const task = process.argv[3] || 'all';

async function footfall() {
  const rl = readline.createInterface({ input: fs.createReadStream(csv, 'utf8') });
  const days = {}; let first = true;
  for await (const line of rl) {
    if (first) { first = false; continue; }
    const m = line.match(/^\w+,(\d{4})\/(\d\d)\/(\d\d) (\d\d):/); if (!m) continue;
    const d = `${m[1]}-${m[2]}-${m[3]}`, h = +m[4];
    (days[d] ||= { total: 0, hourly: Array(24).fill(0) });
    days[d].total++; days[d].hourly[h]++;
  }
  fs.writeFileSync(new URL('footfall.json', OUT), JSON.stringify(days));
  console.log('footfall days', Object.keys(days).length);
}
async function weather() {
  const u = 'https://archive-api.open-meteo.com/v1/archive?latitude=51.9625&longitude=7.6256&start_date=2025-11-10&end_date=2026-01-19&daily=temperature_2m_mean,temperature_2m_max,temperature_2m_min,precipitation_sum,sunshine_duration&timezone=Europe%2FBerlin';
  const j = await (await fetch(u)).json();
  fs.writeFileSync(new URL('weather.json', OUT), JSON.stringify(j));
  console.log('weather days', j.daily?.time?.length);
}
async function trends() {
  const gt = (await import('google-trends-api')).default;
  const r = await gt.interestOverTime({ keyword: 'Münster', geo: 'DE', startTime: new Date('2025-11-10'), endTime: new Date('2026-01-19T23:59:59') });
  const j = JSON.parse(r); fs.writeFileSync(new URL('trends.json', OUT), JSON.stringify(j));
  console.log('trends points', j.default.timelineData.length, j.default.timelineData[0]?.formattedTime);
  try {
    const q = JSON.parse(await gt.relatedQueries({ keyword: 'Münster', geo: 'DE', startTime: new Date('2025-11-10'), endTime: new Date('2026-01-19') }));
    fs.writeFileSync(new URL('related.json', OUT), JSON.stringify(q)); console.log('related ok');
  } catch (e) { console.log('related failed', e.message); }
}
if (task === 'all' || task === 'footfall') await footfall();
if (task === 'all' || task === 'weather') await weather();
if (task === 'all' || task === 'trends') await trends().catch(e => console.log('TRENDS FAILED', e.message?.slice(0, 300)));
