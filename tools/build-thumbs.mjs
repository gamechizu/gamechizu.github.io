// Run from tools/ after the map files exist: node build-thumbs.mjs -> writes ../thumbs.json
import fs from 'fs';
import { topology } from 'topojson-server';
import * as topo from 'topojson-client';
import * as simp from 'topojson-simplify';
import { geoPath, geoTransform } from 'd3-geo';
import pc from 'polygon-clipping';
const out = {};
// thumbnails are rebuilt from the game data: union of all areas, simplified hard
for (const [id, file, wgt] of [['japan', '../japan.json', 0.6], ['hongkong', '../hongkong.json', 1.2], ['taiwan', '../taiwan.json', 0.8], ['taipei', '../taipei.json', 1.2], ['world', '../world.json', 8], ['usa', '../usa.json', 3]]) {
  const R = JSON.parse(fs.readFileSync(file));
  // parse path strings back to polygons
  const polys = [];
  for (const a of R.areas) for (const ring of a.d.split('M').filter(Boolean)) {
    const pts = ring.replace(/Z/g, '').split('L').map(p => p.split(',').map(Number));
    if (pts.length > 2) polys.push([[...pts, pts[0]]]);
  }
  const fc = { type: 'FeatureCollection', features: polys.map(p => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates: p } })) };
  let tp = topology({ f: fc }, 1e4); tp = simp.simplify(simp.presimplify(tp, simp.planarTriangleArea), wgt);
  const merged = topo.merge(tp, tp.objects.f.geometries);
  const path = geoPath().digits(0);
  const keep = { type: 'MultiPolygon', coordinates: merged.coordinates.filter(p => geoPath().area({ type: 'Polygon', coordinates: p }) > 1.5) };
  const t = { w: R.w, h: R.h, d: path(keep) };
  // Taipei: the stations fill only a part of the map, so cut the outline to that part (with some land at the sides, to fill the wide card)
  if (id === 'taipei') {
    const xs = R.points.map(p => p.x), ys = R.points.map(p => p.y), pad = 8, side = 70, x0 = Math.min(...xs) - side, y0 = Math.min(...ys) - pad;
    for (const p of R.points) { p.x -= x0; p.y -= y0; }
    t.w = Math.round(Math.max(...xs) - x0 + side); t.h = Math.round(Math.max(...ys) - y0 + pad);
    const move = ([x, y]) => [x - x0, y - y0];
    t.d = path({ type: 'MultiPolygon', coordinates: pc.intersection(keep.coordinates.map(p => p.map(r => r.map(move))), [[[[0, 0], [t.w, 0], [t.w, t.h], [0, t.h], [0, 0]]]]) });
  }
  if (R.lines) t.lines = R.lines.map(l => ({ c: l.color, s: l.segs.map(s => s.map(i => { const p = R.points.find(q => q.id === i); return Math.round(p.x) + ',' + Math.round(p.y); }).join(' ')) }));
  out[id] = t;
}
fs.writeFileSync('../thumbs.json', JSON.stringify(out));
console.log('thumbs bytes', fs.statSync('../thumbs.json').size);
