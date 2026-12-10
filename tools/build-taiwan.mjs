// Run from tools/: node build-taiwan.mjs  -> writes ../taiwan.json and preview/taiwan.svg
// Needs the source first: download the SHP zip of data.gov.tw dataset 7442 (直轄市、縣市界線(TWD97經緯度))
// and unzip it into src/taiwan/ (see README.md).
// Builds taiwan.json: 22 municipalities and counties (Ministry of the Interior, NLSC; Open Government Data License v1.0).
import fs from 'fs';
import * as shapefile from 'shapefile';
import { topology } from 'topojson-server';
import * as topo from 'topojson-client';
import * as simp from 'topojson-simplify';
import { geoMercator, geoPath, geoTransform } from 'd3-geo';
import polylabel from 'polylabel';

const SRC = fs.readdirSync('src/taiwan').find(f => /^COUNTY_MOI_.*\.shp$/i.test(f));
if (!SRC) throw new Error('src/taiwan/COUNTY_MOI_*.shp not found: unzip the data.gov.tw 7442 SHP zip into src/taiwan/');
const fc0 = await shapefile.read('src/taiwan/' + SRC, 'src/taiwan/' + SRC.replace(/\.shp$/i, '.dbf'), { encoding: 'utf-8' });

// group: 0 north, 1 central, 2 south, 3 east, 4 outlying islands
const GROUP = { A: 0, F: 0, C: 0, H: 0, O: 0, J: 0, G: 0, K: 1, B: 1, N: 1, M: 1, P: 1, I: 2, Q: 2, D: 2, E: 2, T: 2, U: 3, V: 3, X: 4, W: 4, Z: 4 };
// Taiwan, Penghu and the small islands nearby stay in their true places (lng/lat box);
// Kinmen and Matsu are far to the west and go into boxes at the top left. Dongsha, Taiping and other far islands are left out.
const MAIN = [119.25, 21.85, 122.05, 25.32];
// Wuqiu (part of Kinmen County, far to the north east of Kinmen) is left out.
const INSETS = { Z: { x: 12, y: 12, k: 2, box: [119.8, 25.9, 120.6, 26.45] }, W: { x: 12, y: 180, k: 1.8, box: [118.1, 24.35, 118.55, 24.55] } };

const polysOf = g => g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
const inBox = (p, [x0, y0, x1, y1]) => p[0].every(([x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
const feats = fc0.features.map(f => {
  const id = f.properties.COUNTYID;
  if (!(id in GROUP)) throw new Error('unknown county ' + id);
  const polys = polysOf(f.geometry).filter(p => inBox(p, INSETS[id] ? INSETS[id].box : MAIN));
  return { type: 'Feature', id, properties: f.properties, geometry: { type: 'MultiPolygon', coordinates: polys } };
});
if (feats.length !== 22) throw new Error('expected 22 counties, got ' + feats.length);

// simplify in lng/lat with shared borders kept (topology)
let tp = topology({ c: { type: 'FeatureCollection', features: feats } }, 1e5);
tp = simp.simplify(simp.presimplify(tp), +(process.argv[2] || 5e-6));
const fc = topo.feature(tp, tp.objects.c);

const W = 540;
const mainFc = { type: 'FeatureCollection', features: fc.features.filter(f => !INSETS[f.id]) };
const proj = geoMercator().fitWidth(W - 160, mainFc);
{ const [tx, ty] = proj.translate(); proj.translate([tx + 150, ty + 10]); }
const H = Math.ceil(geoPath(proj).bounds(mainFc)[1][1]) + 10;

// each inset: projected with the main projection, scaled by k, moved so its top left is at (x, y)
const insets = [], tfOf = {};
for (const [id, s] of Object.entries(INSETS)) {
  const f = fc.features.find(q => q.id === id);
  // planar bounds of the projected points (d3's spherical bounds go wrong on tiny rings with the other winding)
  const pts = polysOf(f.geometry).flat(2).map(c => proj(c));
  const x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
  const pad = 8;
  tfOf[id] = ([x, y]) => [s.x + pad + (x - x0) * s.k, s.y + pad + (y - y0) * s.k];
  insets.push({ x: s.x, y: s.y, w: Math.round((x1 - x0) * s.k + pad * 2), h: Math.round((y1 - y0) * s.k + pad * 2) });
}
const toXY = id => { const tf = tfOf[id]; return c => { const p = proj(c); return tf ? tf(p) : p; }; };

const r1 = v => Math.round(v * 10) / 10;
const ringArea = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(a / 2); };
const areas = fc.features.map(f => {
  const xy = toXY(f.id);
  // project to screen units, drop specks
  const polys = polysOf(f.geometry).map(p => p.map(r => r.map(xy))).filter(p => ringArea(p[0]) > 0.6);
  if (!polys.length) throw new Error('no polygons left for ' + f.id);
  const path = geoPath(geoTransform({ point(x, y) { this.stream.point(x, y); } })).digits(1);
  const d = path({ type: 'MultiPolygon', coordinates: polys });
  const big = polys.reduce((m, p) => ringArea(p[0]) > ringArea(m[0]) ? p : m);
  const [lx, ly] = polylabel(big, 0.5);
  const xs = big[0].map(c => c[0]), ys = big[0].map(c => c[1]);
  const p = f.properties, extra = {};
  // small or scattered islands get a bigger tap target
  if (f.id === 'X' || INSETS[f.id]) extra.hit = 14;
  // the source writes 臺 (臺北市); the game follows Google Maps and everyday use: 台北市
  return { id: f.id, name: p.COUNTYNAME.replace(/臺/g, '台'), en: p.COUNTYENG, group: GROUP[f.id], lx: r1(lx), ly: r1(ly),
    w: r1(Math.max(...xs) - Math.min(...xs)), h: r1(Math.max(...ys) - Math.min(...ys)), ...extra, d };
}).sort((a, b) => a.id.localeCompare(b.id));

const out = {
  id: 'taiwan', w: W, h: H, insets, areas,
  groups: [
    { en: 'North', zh: '北部', ja: '北部' }, { en: 'Central', zh: '中部', ja: '中部' }, { en: 'South', zh: '南部', ja: '南部' },
    { en: 'East', zh: '東部', ja: '東部' }, { en: 'Outlying islands', zh: '離島', ja: '離島' },
  ],
  source: 'Ministry of the Interior (NLSC), municipality and county boundaries, Open Government Data License v1.0',
};
fs.writeFileSync('../taiwan.json', JSON.stringify(out));
console.log('taiwan.json bytes', fs.statSync('../taiwan.json').size, 'W', W, 'H', H);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="100%" height="100%" fill="#bcd"/>` +
  insets.map(i => `<rect x="${i.x}" y="${i.y}" width="${i.w}" height="${i.h}" fill="none" stroke="#555" stroke-dasharray="4 3"/>`).join('') +
  areas.map(a => `<path d="${a.d}" fill="hsl(${a.group * 70},45%,82%)" stroke="#333" stroke-width=".4"/>`).join('') +
  areas.map(a => `<circle cx="${a.lx}" cy="${a.ly}" r="${a.hit || 1.5}" fill="${a.hit ? 'none' : 'red'}" stroke="red" stroke-width=".4"/><text x="${a.lx}" y="${a.ly - 3}" font-size="8" text-anchor="middle">${a.name}</text>`).join('') + '</svg>';
fs.mkdirSync('preview', { recursive: true });
fs.writeFileSync('preview/taiwan.svg', svg);
