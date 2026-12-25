// Run from tools/: node build-hongkong.mjs  -> writes ../hongkong.json and preview/hongkong.svg
// Needs two sources first, see README.md: src/HKMap (git clone) and src/hongkong/hksar_18_district_boundary.json (Home Affairs Department)
// Builds hongkong.json: 18 districts (Paul Chu HKMap, MIT) + MTR heavy-rail stations (Lands Department iGeoCom via DATA.GOV.HK).
import fs from 'fs';
import { topology } from 'topojson-server';
import * as topo from 'topojson-client';
import * as simp from 'topojson-simplify';
import { geoMercator, geoPath } from 'd3-geo';
import polylabel from 'polylabel';

const D = [
  ['CW', 'Central and Western', '中西區', 0], ['WC', 'Wan Chai', '灣仔區', 0], ['EA', 'Eastern', '東區', 0], ['SO', 'Southern', '南區', 0],
  ['YTM', 'Yau Tsim Mong', '油尖旺區', 1], ['SSP', 'Sham Shui Po', '深水埗區', 1], ['KC', 'Kowloon City', '九龍城區', 1], ['WTS', 'Wong Tai Sin', '黃大仙區', 1], ['KT', 'Kwun Tong', '觀塘區', 1],
  ['KWT', 'Kwai Tsing', '葵青區', 2], ['TW', 'Tsuen Wan', '荃灣區', 2], ['TM', 'Tuen Mun', '屯門區', 2], ['YL', 'Yuen Long', '元朗區', 2], ['N', 'North', '北區', 2],
  ['TP', 'Tai Po', '大埔區', 2], ['ST', 'Sha Tin', '沙田區', 2], ['SK', 'Sai Kung', '西貢區', 2], ['IS', 'Islands', '離島區', 2],
];
const polysOf = g => g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : g.type === 'GeometryCollection' ? g.geometries.flatMap(polysOf) : [];
import pc from 'polygon-clipping';
import rewind from '@mapbox/geojson-rewind';
// Penny's Bay reclamation (Disneyland) is missing from the source; add a rough outline to Islands
const PENNY = [[[114.0300, 22.3290], [114.0420, 22.3305], [114.0560, 22.3255], [114.0605, 22.3150], [114.0550, 22.3045], [114.0420, 22.3015], [114.0330, 22.3075], [114.0295, 22.3200], [114.0300, 22.3290]]];
const feats = D.map(([id, en, zh, group]) => {
  const j = JSON.parse(fs.readFileSync(`src/HKMap/json/${en}.json`));
  let polys = j.features.flatMap(f => polysOf(f.geometry)).map(p => p.map(r => r.map(c => c.slice(0, 2))));
  if (id === 'IS') polys = pc.union(polys, [PENNY]);
  return { type: 'Feature', id: 'd' + id, properties: { en, zh, group }, geometry: { type: 'MultiPolygon', coordinates: polys } };
});
// Places where the source is out of date, incomplete or too rough follow the official boundary (Home Affairs Department via DATA.GOV.HK).
// Only the dividing line is taken from it: its districts include the sea, so the coast stays as in the source.
const official = JSON.parse(fs.readFileSync('src/hongkong/hksar_18_district_boundary.json')).features;
const off = zh => polysOf(official.find(f => f.properties['地區'] === zh).geometry).map(p => p.map(r => r.map(c => c.slice(0, 2))));
const geom = id => feats.find(f => f.id === 'd' + id).geometry;
const give = (from, to, part) => {
  if (!part.length) throw new Error(`nothing to move from ${from} to ${to}`);
  geom(from).coordinates = pc.difference(geom(from).coordinates, part);
  geom(to).coordinates = pc.union(geom(to).coordinates, part);
};
// Victoria Park and Tin Hau: Wan Chai since 2016. The box leaves the rest of the border alone
const TIN_HAU = [[[114.175, 22.277], [114.200, 22.277], [114.200, 22.295], [114.175, 22.295], [114.175, 22.277]]];
give('EA', 'WC', pc.intersection(geom('EA').coordinates, off('灣仔區'), [TIN_HAU]));
// The north of the Penny's Bay reclamation: Tsuen Wan
give('IS', 'TW', pc.intersection([PENNY], off('荃灣區')));
// Two whole borders, so that Yuen Po Street Bird Garden and Shing Mun Reservoir are on the right side:
// join both districts, take away what belongs to a, and give a all that is left over, so that they share the same edge.
// Specks below about 1 px² are dropped (the map leaves out islands that small anyway)
const size = r => Math.abs(r.reduce((sum, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return sum + (x - r[0][0]) * (v - r[0][1]) - (u - r[0][0]) * (y - r[0][1]); }, 0) / 2);
const clean = polys => polys.map(p => p.filter(r => size(r) > 1e-6)).filter(p => p.length);
for (const [a, b, zhA, zhB] of [['KC', 'YTM', '九龍城區', '油尖旺區'], ['KWT', 'TW', '葵青區', '荃灣區']]) {
  const both = clean(pc.union(geom(a).coordinates, geom(b).coordinates));
  const keep = pc.difference(geom(a).coordinates, off(zhB)), moved = pc.intersection(geom(b).coordinates, off(zhA));
  geom(b).coordinates = clean(pc.difference(both, keep, moved));
  geom(a).coordinates = clean(pc.difference(both, geom(b).coordinates));
}
const fc0 = rewind({ type: 'FeatureCollection', features: feats }, true);
const W = 600;
const proj = geoMercator().fitWidth(W, fc0);
const H = Math.ceil(geoPath(proj).bounds(fc0)[1][1]) + 2;
let tp = topology({ d: fc0 }, 1e5);
tp = simp.simplify(simp.presimplify(tp), +(process.argv[2] || 3e-7));
const fc = topo.feature(tp, tp.objects.d);
const path = geoPath(proj).digits(1), full = geoPath(proj);
const r1 = v => Math.round(v * 10) / 10;
const areas = fc.features.map(f => {
  const polys = polysOf(f.geometry).filter(p => full.area({ type: 'Polygon', coordinates: p }) > 1.2);
  const g = { type: 'MultiPolygon', coordinates: polys };
  const big = polys.reduce((m, p) => full.area({ type: 'Polygon', coordinates: p }) > full.area({ type: 'Polygon', coordinates: m }) ? p : m);
  const [lx, ly] = polylabel([big[0].map(c => proj(c))], 0.5);
  const [[x0, y0], [x1, y1]] = full.bounds({ type: 'Polygon', coordinates: big });
  return { id: f.id, name: f.properties.zh, en: f.properties.en, group: f.properties.group, lx: r1(lx), ly: r1(ly), w: r1(x1 - x0), h: r1(y1 - y0), d: path(g) };
});
// MTR
const st = JSON.parse(fs.readFileSync('data/mtr-stations.json'));
const points = st.map(s => { const [x, y] = proj([s.lng, s.lat]); return { id: s.id, name: s.zh, en: s.en, x: r1(x), y: r1(y) }; });
const L = (id, zh, en, color, ...segs) => ({ id, name: zh, en, color, segs: segs.map(s => s.split(' ')) });
const lines = [
  L('ISL', '港島綫', 'Island Line', '#0075c2', 'KET HKU SYP SHW CEN ADM WAC CAB TIH FOH NOP QUB TAK SWH SKW HFC CHW'),
  L('TWL', '荃灣綫', 'Tsuen Wan Line', '#e2231a', 'CEN ADM TST JOR YMT MOK PRE SSP CSW LCK MEF LAK KWF KWH TWH TSW'),
  L('KTL', '觀塘綫', 'Kwun Tong Line', '#00a040', 'WHA HOM YMT MOK PRE SKM KOT LOF WTS DIH CHH KOB NTK KWT LAT YAT TIK'),
  L('TKL', '將軍澳綫', 'Tseung Kwan O Line', '#7d499d', 'NOP QUB YAT TIK TKO HAH POA', 'TKO LHP'),
  L('EAL', '東鐵綫', 'East Rail Line', '#53b7e8', 'ADM EXC HUH MKK KOT TAW SHT FOT RAC UNI TAP TWO FAN SHS LOW', 'SHS LMC'),
  L('TML', '屯馬綫', 'Tuen Ma Line', '#9a3b26', 'WKS MOS HEO TSH SHM CIO STW CKT TAW HIK DIH KAT SUW TKW HOM HUH ETS AUS NAC MEF TWW KSR YUL LOP TIS SIH TUM'),
  L('TCL', '東涌綫', 'Tung Chung Line', '#f38b00', 'HOK KOW OLY NAC LAK TSY SUN TUC'),
  L('AEL', '機場快綫', 'Airport Express', '#00888a', 'HOK KOW TSY AIR AWE'),
  L('DRL', '迪士尼綫', 'Disneyland Resort Line', '#f173ac', 'SUN DIS'),
  L('SIL', '南港島綫', 'South Island Line', '#b5bd00', 'ADM OCP WCH LET SOH'),
];
const ids = new Set(points.map(p => p.id));
for (const l of lines) for (const s of l.segs) for (const i of s) if (!ids.has(i)) throw new Error('missing ' + i);
const used = new Set(lines.flatMap(l => l.segs.flat()));
if (used.size !== points.length) throw new Error('unused stations ' + points.filter(p => !used.has(p.id)).map(p => p.id));
// Landmarks for orientation in the MTR mode. Names that match or contain a station name are left out on purpose.
// t: m = mountain, s = sight, w = water, x = outside Hong Kong
const LM = [
  ['太平山頂', 'The Peak', 22.2712, 114.1497, 'm'], ['獅子山', 'Lion Rock', 22.3522, 114.1867, 'm'], ['大帽山', 'Tai Mo Shan', 22.4108, 114.1244, 'm'],
  ['天壇大佛', 'Tian Tan Buddha', 22.2540, 113.9050, 's'], ['維多利亞公園', 'Victoria Park', 22.2817, 114.1885, 's'], ['香港體育館', 'HK Coliseum', 22.3018, 114.1817, 's'],
  ['星光大道', 'Avenue of Stars', 22.2933, 114.1745, 's'], ['鐘樓', 'Clock Tower', 22.2935, 114.1695, 's'], ['金紫荊廣場', 'Golden Bauhinia Square', 22.2848, 114.1745, 's'],
  ['志蓮淨苑', 'Chi Lin Nunnery', 22.3405, 114.2047, 's'], ['女人街', "Ladies' Market", 22.3190, 114.1712, 's'], ['廟街', 'Temple Street', 22.3065, 114.1700, 's'],
  ['鴨寮街', 'Apliu Street', 22.3297, 114.1622, 's'], ['M+', 'M+', 22.3007, 114.1597, 's'], ['青馬大橋', 'Tsing Ma Bridge', 22.3507, 114.0743, 's'],
  ['香港濕地公園', 'Wetland Park', 22.4668, 114.0091, 's'], ['跑馬地', 'Happy Valley', 22.2720, 114.1830, 's'], ['赤柱', 'Stanley', 22.2185, 114.2125, 's'],
  ['淺水灣', 'Repulse Bay', 22.2363, 114.1967, 's'], ['香港仔', 'Aberdeen', 22.2475, 114.1545, 's'], ['鯉魚門', 'Lei Yue Mun', 22.2900, 114.2382, 's'],
  ['九龍寨城公園', 'Walled City Park', 22.3321, 114.1903, 's'], ['黃金海岸', 'Gold Coast', 22.3705, 113.9870, 's'], ['蘭桂坊', 'Lan Kwai Fong', 22.2810, 114.1556, 's'],
  ['時代廣場', 'Times Square', 22.2781, 114.1822, 's'], ['葵青貨櫃碼頭', 'Container Terminals', 22.3420, 114.1170, 's'], ['香港科學園', 'Science Park', 22.4253, 114.2104, 's'],
  ['新城市廣場', 'New Town Plaza', 22.3818, 114.1883, 's'],
  // positions checked with the Lands Department location search (www.map.gov.hk)
  ['石湖墟', 'Shek Wu Hui', 22.5041, 114.1283, 's'], ['蓬瀛仙館', 'Fung Ying Seen Koon', 22.4903, 114.1382, 's'], ['米埔', 'Mai Po', 22.4990, 114.0532, 's'],
  ['香港鐵路博物館', 'HK Railway Museum', 22.4482, 114.1639, 's'], ['林村許願樹', 'Lam Tsuen Wishing Tree', 22.4567, 114.1426, 's'], ['嘉道理農場', 'Kadoorie Farm', 22.4334, 114.1176, 's'],
  ['吉慶圍', 'Kat Hing Wai', 22.4394, 114.0642, 's'], ['南生圍', 'Nam Sang Wai', 22.4586, 114.0338, 's'], ['屏山文物徑', 'Ping Shan Heritage Trail', 22.4458, 114.0103, 's'],
  ['青松觀', 'Ching Chung Koon', 22.4061, 113.9732, 's'], ['青山禪院', 'Tsing Shan Monastery', 22.3920, 113.9593, 's'],
  ['三棟屋博物館', 'Sam Tung Uk Museum', 22.3720, 114.1203, 's'], ['萬佛寺', 'Ten Thousand Buddhas', 22.3877, 114.1848, 's'],
  ['科大', 'HKUST', 22.3368, 114.2641, 's'], ['清水灣', 'Clear Water Bay', 22.2844, 114.2956, 's'], ['apm', 'apm', 22.3124, 114.2252, 's'], ['MegaBox', 'MegaBox', 22.3197, 114.2085, 's'],
  ['港珠澳大橋', 'HK-Zhuhai-Macao Bridge', 22.3175, 113.9517, 's'], ['東薈城', 'Citygate', 22.2898, 113.9408, 's'], ['愉景灣', 'Discovery Bay', 22.2977, 114.0127, 's'], ['長洲', 'Cheung Chau', 22.2092, 114.0293, 's'],
  ['怪獸大廈', 'Monster Building', 22.2842, 114.2120, 's'], ['石澳', 'Shek O', 22.2289, 114.2494, 's'],
  ['中山紀念公園', 'Sun Yat Sen Memorial Park', 22.2896, 114.1446, 's'], ['香港電影資料館', 'HK Film Archive', 22.2851, 114.2221, 's'], ['海防博物館', 'Museum of Coastal Defence', 22.2825, 114.2353, 's'],
  ['新港城中心', 'MOSTown', 22.4242, 114.2319, 's'], ['威爾斯親王醫院', 'Prince of Wales Hospital', 22.3797, 114.2019, 's'], ['曾大屋', 'Tsang Tai Uk', 22.3738, 114.1906, 's'], ['望夫石', 'Amah Rock', 22.3595, 114.1798, 's'],
  ['牛棚藝術村', 'Cattle Depot', 22.3208, 114.1915, 's'], ['如心廣場', 'Nina Tower', 22.3684, 114.1129, 's'], ['YOHO Mall', 'YOHO Mall', 22.4455, 114.0378, 's'], ['嶺大', 'Lingnan U', 22.4104, 113.9832, 's'],
  ['香港知專設計學院', 'HK Design Institute', 22.3058, 114.2535, 's'], ['香港單車館', 'HK Velodrome', 22.3131, 114.2625, 's'], ['新都城', 'Metro City', 22.3224, 114.2569, 's'], ['電視廣播城', 'TVB City', 22.2803, 114.2732, 's'],
  ['饒宗頤文化館', 'Jao Tsung-I Academy', 22.3382, 114.1422, 's'], ['瑪嘉烈醫院', 'Princess Margaret Hospital', 22.3409, 114.1347, 's'], ['葵涌廣場', 'Kwai Chung Plaza', 22.3581, 114.1276, 's'], ['又一城', 'Festival Walk', 22.3370, 114.1749, 's'],
  ['迪欣湖', 'Inspiration Lake', 22.3235, 114.0372, 's'], ['11 SKIES', '11 SKIES', 22.3174, 113.9413, 's'], ['彭福公園', 'Penfold Park', 22.3999, 114.2071, 's'],
  ['維多利亞港', 'Victoria Harbour', 22.2915, 114.1640, 'w'], ['吐露港', 'Tolo Harbour', 22.4450, 114.2450, 'w'], ['深圳', 'Shenzhen', 22.5430, 114.0950, 'x'],
];
// Landmarks with a picture (symbol lm-<icon> in ../index.html): name: [icon, z]. z 1: shown from the start if there is room; z 2: only when zoomed in
const PIC = {
  '天壇大佛': ['buddha', 1], '太平山頂': ['peaktram', 1], '獅子山': ['lion', 1], '大帽山': ['mountain', 1], '青馬大橋': ['longbridge', 1], '維多利亞港': ['ferry', 1], '鐘樓': ['clock', 1],
  '港珠澳大橋': ['sailbridge', 1], '長洲': ['bun', 1], '赤柱': ['market', 1], '淺水灣': ['beach', 1], '香港濕地公園': ['bird', 1], '林村許願樹': ['wishtree', 1], '香港鐵路博物館': ['train', 1], '萬佛寺': ['pagoda', 1],
  '葵青貨櫃碼頭': ['crane', 1], '金紫荊廣場': ['flower', 2], 'M+': ['museum', 2], '怪獸大廈': ['flats', 2], '廟街': ['market', 2], '女人街': ['shops', 2], '志蓮淨苑': ['palace', 2], '九龍寨城公園': ['garden', 2],
};
// Pictures without a name, because the name is the station's: Disneyland, Ocean Park, Wong Tai Sin Temple, the airport, Sha Tin Racecourse
const NAMELESS = [['castle', 1, 22.3143, 114.0397], ['dolphin', 1, 22.2357, 114.1690], ['temple', 2, 22.3442, 114.1908], ['plane', 1, 22.3158, 113.9103], ['horse', 1, 22.4040, 114.2053]];
const landmarks = LM.map(([name, en, lat, lng, t]) => { const [x, y] = proj([lng, lat]), p = PIC[name]; return { name, en, x: r1(x), y: r1(y), ...(p ? { t: 'i', icon: p[0], z: p[1] } : { t }) }; });
for (const [icon, z, lat, lng] of NAMELESS) { const [x, y] = proj([lng, lat]); landmarks.push({ name: '', en: '', x: r1(x), y: r1(y), t: 'i', icon, z }); }
for (const n in PIC) if (!LM.some(l => l[0] === n)) throw new Error('picture without landmark: ' + n);
landmarks.sort((a, b) => (a.t === 'i' ? a.z : 3) - (b.t === 'i' ? b.z : 3)); // the game places them in this order
const out = {
  id: 'hongkong', w: W, h: H, insets: [], areas, points, lines, landmarks,
  groups: [{ en: 'Hong Kong Island', zh: '港島', ja: '香港島' }, { en: 'Kowloon', zh: '九龍', ja: '九龍' }, { en: 'New Territories', zh: '新界', ja: '新界' }],
};
fs.writeFileSync('../hongkong.json', JSON.stringify(out));
console.log('hongkong.json bytes', fs.statSync('../hongkong.json').size, 'H', H);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="100%" height="100%" fill="#bcd"/>` +
  areas.map(a => `<path d="${a.d}" fill="hsl(${a.group * 90},40%,85%)" stroke="#555" stroke-width=".3"/>`).join('') +
  lines.map(l => l.segs.map(s => `<polyline points="${s.map(i => { const p = points.find(q => q.id === i); return p.x + ',' + p.y; }).join(' ')}" fill="none" stroke="${l.color}" stroke-width="1.6"/>`).join('')).join('') +
  points.map(p => `<circle cx="${p.x}" cy="${p.y}" r="1.3" fill="#fff" stroke="#000" stroke-width=".4"/>`).join('') +
  areas.map(a => `<text x="${a.lx}" y="${a.ly}" font-size="6" text-anchor="middle">${a.name}</text>`).join('') + '</svg>';
fs.mkdirSync('preview', { recursive: true });
fs.writeFileSync('preview/hongkong.svg', svg);
