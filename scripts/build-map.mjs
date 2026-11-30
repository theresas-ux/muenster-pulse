// Converts the OpenStreetMap extract (scripts/raw/osm-area.json, fetched once via Overpass API)
// into compact SVG path data for an offline vector map: src/data/map-vector.json
// Map data © OpenStreetMap contributors, ODbL.
import fs from 'node:fs';

const osm = JSON.parse(fs.readFileSync(new URL('./raw/osm-area.json', import.meta.url)));
const BBOX = { s: 51.9566, w: 7.6218, n: 51.9646, e: 7.6348 };
const LOC = { lat: 51.9594184, lng: 7.6274582 }; // counting point: junction Ludgeristraße / Hötteweg (sensor zones in the CSV)
const kx = Math.cos((((BBOX.s + BBOX.n) / 2) * Math.PI) / 180);
const W = 1000, scale = W / ((BBOX.e - BBOX.w) * kx), H = Math.round((BBOX.n - BBOX.s) * scale);
const px = (lon, lat) => [((lon - BBOX.w) * kx * scale), ((BBOX.n - lat) * scale)];
const r1 = (v) => Math.round(v * 10) / 10;
const toD = (geom, close) => geom.map((g, i) => { const [x, y] = px(g.lon, g.lat); return `${i ? 'L' : 'M'}${r1(x)} ${r1(y)}`; }).join('') + (close ? 'Z' : '');

const MAJOR = ['primary', 'secondary', 'secondary_link', 'tertiary', 'busway'];
const MINOR = ['residential', 'unclassified', 'living_street', 'service', 'pedestrian'];
const FOOT = ['footway', 'path', 'cycleway', 'steps'];
const out = { width: W, height: H, buildings: [], water: [], major: [], minor: [], foot: [], focus: [], labels: [] };

const named = {};
for (const e of osm.elements) {
  if (!e.geometry || e.geometry.length < 2) continue;
  const t = e.tags || {};
  if (t.building) { out.buildings.push(toD(e.geometry, true)); continue; }
  if (t.natural === 'water') { out.water.push(toD(e.geometry, true)); continue; }
  const hw = t.highway;
  if (!hw || t.indoor === 'yes' || hw === 'corridor' || hw === 'elevator') continue;
  const d = toD(e.geometry, false);
  if (t.name === 'Ludgeristraße') out.focus.push(d);
  else if (MAJOR.includes(hw)) out.major.push(d);
  else if (MINOR.includes(hw)) out.minor.push(d);
  else if (FOOT.includes(hw)) out.foot.push(d);
  if (t.name) {
    const pts = e.geometry.map((g) => px(g.lon, g.lat));
    let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (!named[t.name] || named[t.name].len < len) named[t.name] = { len, pts };
  }
}
// labels for a few landmark streets: midpoint and angle of the longest segment of that name
const LABELS = ['Ludgeristraße', 'Hötteweg', 'Prinzipalmarkt', 'Salzstraße', 'Rothenburg', 'Königsstraße', 'Domplatz', 'Klemensstraße', 'Bogenstraße', 'Aegidiistraße', 'Alter Steinweg'];
for (const name of LABELS) {
  const n = named[name]; if (!n || n.len < 60) continue;
  const half = n.len / 2; let acc = 0;
  for (let i = 1; i < n.pts.length; i++) {
    const [a, b] = [n.pts[i - 1], n.pts[i]], seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (acc + seg >= half) {
      const t = (half - acc) / seg; let ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
      if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
      out.labels.push({ name, x: r1(a[0] + (b[0] - a[0]) * t), y: r1(a[1] + (b[1] - a[1]) * t), angle: Math.round(ang), focus: name === 'Ludgeristraße' });
      break;
    }
    acc += seg;
  }
}
const [lx, ly] = px(LOC.lng, LOC.lat);
out.marker = { x: r1(lx), y: r1(ly) };
for (const k of ['buildings', 'water', 'major', 'minor', 'foot', 'focus']) out[k] = out[k].join('');
fs.writeFileSync(new URL('../src/data/map-vector.json', import.meta.url), JSON.stringify(out));
console.log(`map-vector.json: ${W}x${H}, ${(JSON.stringify(out).length / 1024).toFixed(0)} KB, labels: ${out.labels.map((l) => l.name).join(', ')}`);
