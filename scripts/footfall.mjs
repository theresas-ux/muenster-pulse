// Reads the raw sensor export (data/raw/Ludgeristrasse.csv.gz) and aggregates it.
// Each CSV row is one pedestrian passage. Daily total = number of rows per day = sum of the 24 hourly counts.
import fs from 'node:fs';
import zlib from 'node:zlib';
import readline from 'node:readline';

export const CSV_PATH = new URL('../data/raw/Ludgeristrasse.csv.gz', import.meta.url);

export async function aggregateFootfall(path = CSV_PATH) {
  const input = fs.createReadStream(path).pipe(zlib.createGunzip());
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  const days = {};
  let header = null, rows = 0, skipped = 0;
  for await (const raw of rl) {
    const line = raw.replace(/^﻿/, '');
    if (header === null) {
      header = line;
      const sep = line.includes(';') ? ';' : ',';
      const cols = line.split(sep);
      if (cols[1] !== 'datetime') throw new Error(`Unexpected header: ${line}`);
      continue;
    }
    if (!line.trim()) continue;
    // datetime is the 2nd column, format YYYY/MM/DD HH:MM:SS
    const m = line.match(/^[^,;]*[,;](\d{4})[/-](\d{2})[/-](\d{2}) (\d{2}):/);
    if (!m) { skipped++; continue; }
    rows++;
    const d = `${m[1]}-${m[2]}-${m[3]}`, h = +m[4];
    (days[d] ||= { total: 0, hourly: Array(24).fill(0) });
    days[d].total++;
    days[d].hourly[h]++;
  }
  const dates = Object.keys(days).sort();
  // gaps: calendar days between first and last date without any row
  const gaps = [];
  for (let t = new Date(dates[0] + 'T12:00:00Z'); t <= new Date(dates.at(-1) + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + 1)) {
    const k = t.toISOString().slice(0, 10);
    if (!days[k]) gaps.push(k);
  }
  return { header, rows, skipped, days, dates, from: dates[0], to: dates.at(-1), gaps };
}
