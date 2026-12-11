// Run from tools/: node build-usa.mjs  -> writes ../usa.json and preview/usa.svg
// Needs the source first: US Census Bureau cartographic boundaries, states, 1:5,000,000 (public domain),
// unzipped into src/usa/:
//   https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_state_5m.zip
// Builds usa.json: 50 states, Washington D.C. and the 5 inhabited territories, and the two sets the game offers.
import fs from 'fs';
import * as shapefile from 'shapefile';
import { topology } from 'topojson-server';
import * as topo from 'topojson-client';
import * as simp from 'topojson-simplify';
import { geoConicEqualArea, geoMercator } from 'd3-geo';
import polylabel from 'polylabel';

const SRC = 'src/usa/cb_2024_us_state_5m';
if (!fs.existsSync(SRC + '.shp')) throw new Error(SRC + '.shp not found: unzip the Census zip into src/usa/ (see README.md)');
const fc0 = await shapefile.read(SRC + '.shp', SRC + '.dbf', { encoding: 'utf-8' });

// id (postal code), colour group, zh (Taiwan usage), ja, en, zh in Hong Kong where it differs
// colour group: 0 Northeast, 1 Midwest, 2 South, 3 West, 4 territories (Census Bureau regions)
const C = [
  ['CT', 0, '康乃狄克州', 'コネチカット州', 'Connecticut', '康涅狄格州'], ['ME', 0, '緬因州', 'メイン州', 'Maine'],
  ['MA', 0, '麻薩諸塞州', 'マサチューセッツ州', 'Massachusetts', '馬薩諸塞州'], ['NH', 0, '新罕布夏州', 'ニューハンプシャー州', 'New Hampshire', '新罕布什爾州'],
  ['RI', 0, '羅德島州', 'ロードアイランド州', 'Rhode Island'], ['VT', 0, '佛蒙特州', 'バーモント州', 'Vermont'],
  ['NJ', 0, '紐澤西州', 'ニュージャージー州', 'New Jersey', '新澤西州'], ['NY', 0, '紐約州', 'ニューヨーク州', 'New York'],
  ['PA', 0, '賓夕法尼亞州', 'ペンシルベニア州', 'Pennsylvania'],
  ['IL', 1, '伊利諾州', 'イリノイ州', 'Illinois', '伊利諾伊州'], ['IN', 1, '印第安納州', 'インディアナ州', 'Indiana'],
  ['MI', 1, '密西根州', 'ミシガン州', 'Michigan', '密歇根州'], ['OH', 1, '俄亥俄州', 'オハイオ州', 'Ohio'],
  ['WI', 1, '威斯康辛州', 'ウィスコンシン州', 'Wisconsin', '威斯康星州'], ['IA', 1, '愛荷華州', 'アイオワ州', 'Iowa'],
  ['KS', 1, '堪薩斯州', 'カンザス州', 'Kansas'], ['MN', 1, '明尼蘇達州', 'ミネソタ州', 'Minnesota'],
  ['MO', 1, '密蘇里州', 'ミズーリ州', 'Missouri'], ['NE', 1, '內布拉斯加州', 'ネブラスカ州', 'Nebraska'],
  ['ND', 1, '北達科他州', 'ノースダコタ州', 'North Dakota'], ['SD', 1, '南達科他州', 'サウスダコタ州', 'South Dakota'],
  ['DE', 2, '德拉瓦州', 'デラウェア州', 'Delaware', '特拉華州'], ['FL', 2, '佛羅里達州', 'フロリダ州', 'Florida'],
  ['GA', 2, '喬治亞州', 'ジョージア州', 'Georgia', '佐治亞州'], ['MD', 2, '馬里蘭州', 'メリーランド州', 'Maryland'],
  ['NC', 2, '北卡羅來納州', 'ノースカロライナ州', 'North Carolina'], ['SC', 2, '南卡羅來納州', 'サウスカロライナ州', 'South Carolina'],
  ['VA', 2, '維吉尼亞州', 'バージニア州', 'Virginia', '弗吉尼亞州'], ['WV', 2, '西維吉尼亞州', 'ウェストバージニア州', 'West Virginia', '西弗吉尼亞州'],
  ['AL', 2, '阿拉巴馬州', 'アラバマ州', 'Alabama'], ['KY', 2, '肯塔基州', 'ケンタッキー州', 'Kentucky'],
  ['MS', 2, '密西西比州', 'ミシシッピ州', 'Mississippi'], ['TN', 2, '田納西州', 'テネシー州', 'Tennessee'],
  ['AR', 2, '阿肯色州', 'アーカンソー州', 'Arkansas'], ['LA', 2, '路易斯安那州', 'ルイジアナ州', 'Louisiana'],
  ['OK', 2, '奧克拉荷馬州', 'オクラホマ州', 'Oklahoma', '俄克拉荷馬州'], ['TX', 2, '德州', 'テキサス州', 'Texas'],
  ['AZ', 3, '亞利桑那州', 'アリゾナ州', 'Arizona'], ['CO', 3, '科羅拉多州', 'コロラド州', 'Colorado'],
  ['ID', 3, '愛達荷州', 'アイダホ州', 'Idaho'], ['MT', 3, '蒙大拿州', 'モンタナ州', 'Montana'],
  ['NV', 3, '內華達州', 'ネバダ州', 'Nevada'], ['NM', 3, '新墨西哥州', 'ニューメキシコ州', 'New Mexico'],
  ['UT', 3, '猶他州', 'ユタ州', 'Utah'], ['WY', 3, '懷俄明州', 'ワイオミング州', 'Wyoming'],
  ['AK', 3, '阿拉斯加州', 'アラスカ州', 'Alaska'], ['CA', 3, '加州', 'カリフォルニア州', 'California'],
  ['HI', 3, '夏威夷州', 'ハワイ州', 'Hawaii'], ['OR', 3, '奧勒岡州', 'オレゴン州', 'Oregon', '俄勒岡州'],
  ['WA', 3, '華盛頓州', 'ワシントン州', 'Washington'],
  ['DC', 2, '華盛頓特區', 'ワシントンD.C.', 'Washington, D.C.'],
  ['PR', 4, '波多黎各', 'プエルトリコ', 'Puerto Rico'], ['VI', 4, '美屬維京群島', 'アメリカ領ヴァージン諸島', 'U.S. Virgin Islands', '美屬處女群島'],
  ['GU', 4, '關島', 'グアム', 'Guam'], ['MP', 4, '北馬里亞納群島', '北マリアナ諸島', 'Northern Mariana Islands'],
  ['AS', 4, '美屬薩摩亞', 'アメリカ領サモア', 'American Samoa'],
];
const NAMES = Object.fromEntries(C.map(([id, group, zh, ja, en, hk]) => [id, { group, zh, ja, en, hk }]));
// the game's question sets: "basic" the 50 states, "expert" everything
const STATES = C.slice(0, 50).map(c => c[0]), ALL = C.map(c => c[0]);
if (STATES.includes('DC') || !STATES.includes('WA') || ALL.length !== 56 || new Set(ALL).size !== 56) throw new Error('the name list must be 50 states, then D.C. and 5 territories');

// Far-away places go into boxes, each at its own scale; the bottom right corner stays free for the zoom buttons. x, y, w, h: the box on the map;
// keep: the lng/lat window to draw (far, mostly uninhabited islands are left out); proj: the projection
const conic = (rot, lat, par) => geoConicEqualArea().rotate([rot, 0]).center([0, lat]).parallels(par);
const W = 860, H = 650;
const INSETS = {
  AK: { x: 8, y: 452, w: 214, h: 190, proj: conic(154, 60, [55, 65]) },
  HI: { x: 230, y: 532, w: 132, h: 110, keep: [-161, 18.5, -154, 23], proj: conic(157, 20, [8, 18]) },
  PR: { x: 370, y: 566, w: 104, h: 76, keep: [-67.5, 17.8, -65, 18.6] },
  VI: { x: 482, y: 566, w: 76, h: 76 },
  GU: { x: 566, y: 566, w: 58, h: 76 },
  MP: { x: 632, y: 552, w: 58, h: 90, keep: [145, 14, 146, 15.4] },
  AS: { x: 698, y: 582, w: 98, h: 60, keep: [-171, -14.5, -169.3, -14.1] },
};

const polysOf = g => g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
const inBox = (p, [x0, y0, x1, y1]) => p[0].every(([x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
const feats = fc0.features.filter(f => NAMES[f.properties.STUSPS]).map(f => {
  const id = f.properties.STUSPS, s = INSETS[id], polys = polysOf(f.geometry).filter(p => !s || !s.keep || inBox(p, s.keep));
  if (!polys.length) throw new Error('nothing left of ' + id);
  return { type: 'Feature', id, properties: {}, geometry: { type: 'MultiPolygon', coordinates: polys } };
});
for (const id of ALL) if (!feats.some(f => f.id === id)) throw new Error('missing in source: ' + id);

// simplify in lng/lat with shared borders kept (topology); small places keep their full outline
let tp = simp.presimplify(topology({ c: { type: 'FeatureCollection', features: feats } }, 1e6));
const FULL = new Set(['DC', 'RI', 'PR', 'VI', 'GU', 'MP', 'AS']);
for (const g of tp.objects.c.geometries) if (FULL.has(g.id)) for (const i of g.arcs.flat(2)) for (const pt of tp.arcs[i < 0 ? ~i : i]) pt[2] = Infinity;
tp = simp.simplify(tp, +(process.argv[2] || 0.003));
const fc = topo.feature(tp, tp.objects.c);

// The 48 states and D.C. use the usual Albers projection; points are projected one by one, without d3's clipping
const bounds = pts => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
// scale and move projected points so that they fill the box (bx, by, bw, bh), centred
const fitter = (pts, bx, by, bw, bh) => {
  const [x0, y0, x1, y1] = bounds(pts), k = Math.min(bw / (x1 - x0), bh / (y1 - y0));
  return ([x, y]) => [bx + bw / 2 + (x - (x0 + x1) / 2) * k, by + bh / 2 + (y - (y0 + y1) / 2) * k];
};
const ptsOf = (f, proj) => polysOf(f.geometry).flat(2).map(c => proj(c));
const albers = conic(96, 38, [29.5, 45.5]);
const main = fitter(fc.features.filter(f => !INSETS[f.id]).flatMap(f => ptsOf(f, albers)), 8, 8, W - 16, 545);
const toXY = {}, insets = [];
for (const [id, s] of Object.entries(INSETS)) {
  const proj = s.proj || geoMercator(), pad = 9;
  const fit = fitter(ptsOf(fc.features.find(f => f.id === id), proj), s.x + pad, s.y + pad, s.w - pad * 2, s.h - pad * 2);
  toXY[id] = c => fit(proj(c));
  insets.push({ x: s.x, y: s.y, w: s.w, h: s.h });
}

const r1 = v => Math.round(v * 10) / 10;
const ringArea = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(a / 2); };
const HIT = { DC: 4, RI: 6 }; // too small to tap
const areas = fc.features.map(f => {
  const s = INSETS[f.id], xy = toXY[f.id] || (c => main(albers(c))), n = NAMES[f.id];
  const all = polysOf(f.geometry).map(p => p.map(r => r.map(xy)));
  const big = all.reduce((m, p) => ringArea(p[0]) > ringArea(m[0]) ? p : m);
  const polys = all.filter(p => p === big || ringArea(p[0]) > (s ? 0.3 : 0.6)); // drop specks
  const d = polys.map(p => p.map(r => {
    const q = r.slice(0, -1).map(([x, y]) => r1(x) + ',' + r1(y)).filter((v, i, a) => v !== a[i - 1]);
    return q.length > 2 ? 'M' + q.join('L') + 'Z' : '';
  }).join('')).join('');
  const a = { id: f.id, name: n.zh, hk: n.hk, ja: n.ja, en: n.en, group: n.group, d };
  // scattered islands: label and tap target in the middle of the box; everything else: inside the largest piece
  const isles = s && f.id !== 'AK';
  const [lx, ly] = isles ? [s.x + s.w / 2, s.y + s.h / 2] : polylabel(big, 0.5);
  const [x0, y0, x1, y1] = bounds(isles ? polys.flat(2) : big[0]);
  Object.assign(a, { lx: r1(lx), ly: r1(ly), w: r1(x1 - x0), h: r1(y1 - y0) });
  if (isles) a.hit = Math.round(Math.min(s.w, s.h) / 2) - 2; else if (HIT[f.id]) a.hit = HIT[f.id];
  return a;
}).sort((a, b) => a.id.localeCompare(b.id));

const out = {
  id: 'usa', w: W, h: H, insets, areas,
  sets: { basic: { ids: STATES, view: null }, expert: { ids: ALL, view: null } },
  groups: [
    { en: 'Northeast', zh: '東北部', ja: '北東部' }, { en: 'Midwest', zh: '中西部', ja: '中西部' }, { en: 'South', zh: '南部', ja: '南部' },
    { en: 'West', zh: '西部', ja: '西部' }, { en: 'Territories', zh: '領地', ja: '海外領土' },
  ],
  source: 'U.S. Census Bureau, 2024 Cartographic Boundary Files, states, 1:5,000,000 (public domain)',
};
fs.writeFileSync('../usa.json', JSON.stringify(out));
console.log('usa.json bytes', fs.statSync('../usa.json').size, 'W', W, 'H', H, 'areas', areas.length);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 1.5}" height="${H * 1.5}"><rect width="100%" height="100%" fill="#bcd"/>` +
  insets.map(i => `<rect x="${i.x}" y="${i.y}" width="${i.w}" height="${i.h}" rx="6" fill="none" stroke="#555" stroke-dasharray="4 3"/>`).join('') +
  areas.map(a => `<path d="${a.d}" fill="hsl(${a.group * 70},45%,82%)" stroke="#333" stroke-width=".4"/>`).join('') +
  areas.map(a => `${a.hit ? `<circle cx="${a.lx}" cy="${a.ly}" r="${a.hit}" fill="none" stroke="red" stroke-width=".4"/>` : ''}<text x="${a.lx}" y="${a.ly}" font-size="9" text-anchor="middle">${a.name}</text>`).join('') + '</svg>';
fs.mkdirSync('preview', { recursive: true });
fs.writeFileSync('preview/usa.svg', svg);
