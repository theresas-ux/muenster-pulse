// npm run validate-data: compares src/data/data.json against the raw CSV. Exits 1 on any mismatch.
import fs from 'node:fs';
import { aggregateFootfall } from './footfall.mjs';

const json = JSON.parse(fs.readFileSync(new URL('../src/data/data.json', import.meta.url)));
const csv = await aggregateFootfall();
const errors = [];

if (json.range.from !== csv.from || json.range.to !== csv.to) errors.push(`Range ${json.range.from}–${json.range.to} != CSV ${csv.from}–${csv.to}`);
const jd = json.days.map((d) => d.date);
const expected = csv.dates;
if (jd.length !== expected.length) errors.push(`JSON has ${jd.length} days, CSV has ${expected.length}`);
for (const d of expected) if (!jd.includes(d)) errors.push(`${d}: in CSV but missing in JSON`);
for (const d of json.days) {
  const c = csv.days[d.date];
  if (!c) { errors.push(`${d.date}: in JSON but not in CSV`); continue; }
  if (d.pedestrians !== c.total) errors.push(`${d.date}: JSON ${d.pedestrians} != CSV ${c.total}`);
  if (d.hourly.reduce((s, x) => s + x, 0) !== d.pedestrians) errors.push(`${d.date}: hourly sum != daily total`);
  if (d.hourly.some((v, h) => v !== c.hourly[h])) errors.push(`${d.date}: hourly values differ from CSV`);
  for (const k of ['trends', 'temp', 'precip']) if (d[k] == null) errors.push(`${d.date}: ${k} missing`);
  for (const ch of json.channels) if (!d.channels?.[ch.id]) errors.push(`${d.date}: simulated channel ${ch.id} missing`);
}
const totalJ = json.days.reduce((s, d) => s + d.pedestrians, 0);
if (totalJ !== csv.rows) errors.push(`Total ${totalJ} != CSV rows ${csv.rows}`);

if (errors.length) {
  console.error(`validate-data: FAILED (${errors.length} problems)`);
  errors.slice(0, 50).forEach((e) => console.error('  - ' + e));
  process.exit(1);
}
console.log(`validate-data: OK. ${csv.dates.length} days (${csv.from} to ${csv.to}), ${csv.rows.toLocaleString('en-US')} passages, all daily and hourly values match the CSV.`);
