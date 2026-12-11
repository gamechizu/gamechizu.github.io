// Run from tools/: node build-world.mjs  -> writes ../world.json and preview/world.svg
// Needs the source first: Natural Earth 1:50m Admin 0 - Countries (public domain), unzipped into src/world/:
//   https://naciscdn.org/naturalearth/50m/cultural/ne_50m_admin_0_countries.zip
// Builds world.json: every country as a shape, names for the countries asked in the game, and the sets
// (basic 31, expert 61, one per continent) that the game offers.
import fs from 'fs';
import * as shapefile from 'shapefile';
import { topology } from 'topojson-server';
import * as topo from 'topojson-client';
import * as simp from 'topojson-simplify';
import { geoMercator, geoPath, geoStream } from 'd3-geo';
import polylabel from 'polylabel';

const SRC = 'src/world/ne_50m_admin_0_countries';
if (!fs.existsSync(SRC + '.shp')) throw new Error(SRC + '.shp not found: unzip the Natural Earth zip into src/world/ (see README.md)');
const fc0 = await shapefile.read(SRC + '.shp', SRC + '.dbf', { encoding: 'utf-8' });

// Names follow Google Maps in each language (zh: Taiwan usage).
const C = [
  ['JPN', '日本', '日本', 'Japan'], ['KOR', '南韓', '韓国', 'South Korea'], ['PRK', '北韓', '北朝鮮', 'North Korea'],
  ['CHN', '中國', '中国', 'China'], ['TWN', '台灣', '台湾', 'Taiwan'], ['HKG', '香港', '香港', 'Hong Kong'],
  ['MNG', '蒙古', 'モンゴル', 'Mongolia'], ['VNM', '越南', 'ベトナム', 'Vietnam'], ['THA', '泰國', 'タイ', 'Thailand'],
  ['PHL', '菲律賓', 'フィリピン', 'Philippines'], ['MYS', '馬來西亞', 'マレーシア', 'Malaysia'], ['SGP', '新加坡', 'シンガポール', 'Singapore'],
  ['IDN', '印尼', 'インドネシア', 'Indonesia'], ['MMR', '緬甸', 'ミャンマー', 'Myanmar'], ['IND', '印度', 'インド', 'India'],
  ['NPL', '尼泊爾', 'ネパール', 'Nepal'], ['PAK', '巴基斯坦', 'パキスタン', 'Pakistan'], ['KAZ', '哈薩克', 'カザフスタン', 'Kazakhstan'],
  ['IRN', '伊朗', 'イラン', 'Iran'], ['IRQ', '伊拉克', 'イラク', 'Iraq'], ['SAU', '沙烏地阿拉伯', 'サウジアラビア', 'Saudi Arabia'],
  ['ARE', '阿拉伯聯合大公國', 'アラブ首長国連邦', 'United Arab Emirates'], ['TUR', '土耳其', 'トルコ', 'Türkiye'],
  ['AUS', '澳洲', 'オーストラリア', 'Australia'], ['NZL', '紐西蘭', 'ニュージーランド', 'New Zealand'], ['PNG', '巴布亞紐幾內亞', 'パプアニューギニア', 'Papua New Guinea'],
  ['GBR', '英國', 'イギリス', 'United Kingdom'], ['IRL', '愛爾蘭', 'アイルランド', 'Ireland'], ['FRA', '法國', 'フランス', 'France'],
  ['DEU', '德國', 'ドイツ', 'Germany'], ['ITA', '義大利', 'イタリア', 'Italy'], ['ESP', '西班牙', 'スペイン', 'Spain'],
  ['PRT', '葡萄牙', 'ポルトガル', 'Portugal'], ['NLD', '荷蘭', 'オランダ', 'Netherlands'], ['BEL', '比利時', 'ベルギー', 'Belgium'],
  ['CHE', '瑞士', 'スイス', 'Switzerland'], ['AUT', '奧地利', 'オーストリア', 'Austria'], ['SWE', '瑞典', 'スウェーデン', 'Sweden'],
  ['NOR', '挪威', 'ノルウェー', 'Norway'], ['FIN', '芬蘭', 'フィンランド', 'Finland'], ['DNK', '丹麥', 'デンマーク', 'Denmark'],
  ['POL', '波蘭', 'ポーランド', 'Poland'], ['CZE', '捷克', 'チェコ', 'Czechia'], ['UKR', '烏克蘭', 'ウクライナ', 'Ukraine'],
  ['GRC', '希臘', 'ギリシャ', 'Greece'], ['RUS', '俄羅斯', 'ロシア', 'Russia'],
  ['EGY', '埃及', 'エジプト', 'Egypt'], ['LBY', '利比亞', 'リビア', 'Libya'], ['MAR', '摩洛哥', 'モロッコ', 'Morocco'],
  ['DZA', '阿爾及利亞', 'アルジェリア', 'Algeria'], ['SDN', '蘇丹', 'スーダン', 'Sudan'], ['ETH', '衣索比亞', 'エチオピア', 'Ethiopia'],
  ['SOM', '索馬利亞', 'ソマリア', 'Somalia'], ['KEN', '肯亞', 'ケニア', 'Kenya'], ['TZA', '坦尚尼亞', 'タンザニア', 'Tanzania'],
  ['NGA', '奈及利亞', 'ナイジェリア', 'Nigeria'], ['GHA', '迦納', 'ガーナ', 'Ghana'], ['COD', '剛果民主共和國', 'コンゴ民主共和国', 'DR Congo'],
  ['AGO', '安哥拉', 'アンゴラ', 'Angola'], ['ZAF', '南非', '南アフリカ', 'South Africa'], ['MDG', '馬達加斯加', 'マダガスカル', 'Madagascar'],
  ['USA', '美國', 'アメリカ', 'United States'], ['CAN', '加拿大', 'カナダ', 'Canada'], ['MEX', '墨西哥', 'メキシコ', 'Mexico'],
  ['CUB', '古巴', 'キューバ', 'Cuba'], ['PAN', '巴拿馬', 'パナマ', 'Panama'], ['COL', '哥倫比亞', 'コロンビア', 'Colombia'],
  ['VEN', '委內瑞拉', 'ベネズエラ', 'Venezuela'], ['ECU', '厄瓜多', 'エクアドル', 'Ecuador'], ['PER', '秘魯', 'ペルー', 'Peru'],
  ['BRA', '巴西', 'ブラジル', 'Brazil'], ['BOL', '玻利維亞', 'ボリビア', 'Bolivia'], ['PRY', '巴拉圭', 'パラグアイ', 'Paraguay'],
  ['CHL', '智利', 'チリ', 'Chile'], ['ARG', '阿根廷', 'アルゼンチン', 'Argentina'], ['URY', '烏拉圭', 'ウルグアイ', 'Uruguay'],
];
const ids = s => s.split(' ');
const BASIC = ids('JPN KOR CHN TWN HKG MNG THA PHL IDN IND IRN SAU TUR GBR FRA DEU ITA ESP RUS EGY NGA ZAF USA CAN MEX BRA ARG CHL PER AUS NZL');
// each set: the ids asked, and the lng/lat window the map opens on (null = whole world)
const SETS = {
  basic: [BASIC, null],
  asia: [ids('JPN KOR PRK CHN TWN HKG MNG VNM THA PHL MYS SGP IDN IND PAK KAZ IRN SAU TUR AUS NZL'), [24, -48, 180, 56]],
  europe: [ids('GBR IRL FRA DEU ITA ESP PRT NLD BEL CHE AUT SWE NOR FIN DNK POL CZE UKR GRC RUS'), [-25, 34, 50, 71]],
  africa: [ids('EGY LBY MAR DZA SDN ETH SOM KEN TZA NGA GHA COD AGO ZAF MDG'), [-20, -36, 55, 38]],
  americas: [ids('USA CAN MEX CUB PAN COL VEN ECU PER BRA BOL PRY CHL ARG URY'), [-170, -56, -30, 75]],
  expert: [[...BASIC, ...ids('PRK VNM MYS SGP MMR NPL PAK KAZ IRQ ARE PRT NLD CHE SWE NOR FIN POL UKR GRC MAR DZA ETH KEN COD MDG CUB COL VEN BOL PNG')], null],
};
// Hong Kong names that differ from the Taiwan ones above
const HK = { ITA: '意大利', SAU: '沙特阿拉伯', NGA: '尼日利亞', NZL: '新西蘭', ARE: '阿聯酋', KAZ: '哈薩克斯坦', PNG: '巴布亞新畿內亞',
  ETH: '埃塞俄比亞', KEN: '肯尼亞', TZA: '坦桑尼亞', GHA: '加納', SOM: '索馬里', ECU: '厄瓜多爾' };
for (const id in HK) if (!C.some(c => c[0] === id)) throw new Error('Hong Kong name for an unknown country: ' + id);
const NAMES = Object.fromEntries(C.map(([id, zh, ja, en]) => [id, { zh, ja, en }]));
for (const [k, [list]] of Object.entries(SETS)) for (const id of list) if (!NAMES[id]) throw new Error(`set ${k}: no name for ${id}`);
// colour group by continent: 0 Asia, 1 Europe, 2 Africa, 3 North America, 4 South America, 5 Oceania
const CONT = { 'Asia': 0, 'Europe': 1, 'Africa': 2, 'North America': 3, 'South America': 4, 'Oceania': 5 };
// Somaliland and Northern Cyprus are drawn as part of Somalia and Cyprus, as on Google Maps
const MERGE = { SOL: 'SOM', CYN: 'CYP' };
const DROP = new Set(['ATA']); // Antarctica

const feats = [];
for (const f of fc0.features) {
  const p = f.properties, a3 = p.ADM0_A3;
  if (DROP.has(a3) || !f.geometry) continue;
  const cont = (p.CONTINENT || '').replace(/\0/g, '').trim();
  feats.push({ type: 'Feature', id: a3, properties: { group: CONT[cont] ?? 5 }, geometry: f.geometry });
}
for (const id of Object.keys(NAMES)) if (!feats.some(f => f.id === id)) throw new Error('missing in source: ' + id);

// simplify in lng/lat with shared borders kept (topology), then merge the pairs in MERGE
let tp = topology({ c: { type: 'FeatureCollection', features: feats } }, 1e5);
tp = simp.presimplify(tp);
// small countries that are asked (Singapore, Hong Kong...) would vanish: keep their outlines unsimplified
const span = f => { const c = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).flat(2); const xs = c.map(p => p[0]), ys = c.map(p => p[1]); return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)); };
const SMALL = new Set(feats.filter(f => NAMES[f.id] && span(f) < 2).map(f => f.id));
const arcIds = g => (g.type === 'Polygon' ? [g.arcs] : g.arcs).flat(2).map(i => i < 0 ? ~i : i);
for (const g of tp.objects.c.geometries) if (SMALL.has(g.id)) for (const i of arcIds(g)) for (const pt of tp.arcs[i]) pt[2] = Infinity;
tp = simp.simplify(tp, +(process.argv[2] || 0.06));
const geoms = tp.objects.c.geometries;
const merged = [];
for (const g of geoms) {
  if (MERGE[g.id]) continue;
  const parts = [g, ...geoms.filter(o => MERGE[o.id] === g.id)];
  const geometry = parts.length > 1 ? topo.merge(tp, parts) : topo.feature(tp, g).geometry;
  merged.push({ type: 'Feature', id: g.id, properties: g.properties, geometry });
}

// Web Mercator like Google Maps, cut at 57°S and 78°N
const W = 1000, LAT0 = -57, LAT1 = 78;
const proj = geoMercator().scale(W / (2 * Math.PI)).translate([W / 2, 0]);
const yTop = proj([0, LAT1])[1], yBot = proj([0, LAT0])[1];
proj.translate([W / 2, -yTop]);
const H = Math.round(yBot - yTop);
proj.clipExtent([[0, 0], [W, H]]);
const path = geoPath(proj).digits(1);

const r1 = v => Math.round(v * 10) / 10;
const ringArea = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(a / 2); };
// projected and clipped polygons of a geometry, as [[ring of [x, y]], ...] (rings closed)
const projPolys = geometry => {
  const out = [];
  let poly = null, ring = null;
  const sink = {
    polygonStart() { poly = []; }, polygonEnd() { if (poly.length) out.push(poly); poly = null; },
    lineStart() { ring = []; }, lineEnd() { if (poly && ring.length > 2) { ring.push(ring[0]); poly.push(ring); } ring = null; },
    point(x, y) { if (ring) ring.push([x, y]); }, sphere() {},
  };
  geoStream({ type: 'Feature', geometry }, proj.stream(sink));
  // d3 may emit a polygon's holes before its outer ring: put the largest ring first
  return out.map(p => p.sort((a, b) => ringArea(b) - ringArea(a)));
};

const HIT = { SGP: 5, HKG: 5, ARE: 5 }; // too small to tap at the world view
const areas = [];
for (const f of merged) {
  const polys = projPolys(f.geometry).filter(p => p.length && p[0].length > 3);
  if (!polys.length) continue;
  const named = NAMES[f.id];
  const big = polys.reduce((m, p) => ringArea(p[0]) > ringArea(m[0]) ? p : m);
  // keep small islands only while they are not mere specks; the main polygon always stays
  const keep = polys.filter(p => p === big || ringArea(p[0]) > (named ? 0.15 : 0.4));
  if (!named && ringArea(big[0]) < 0.4) continue; // tiny countries that are never asked
  const d = keep.map(p => p.map(r => 'M' + r.slice(0, -1).map(([x, y]) => r1(x) + ',' + r1(y)).join('L') + 'Z').join('')).join('');
  const a = { id: f.id, group: f.properties.group, d };
  if (named) {
    const [lx, ly] = polylabel(big, 0.5);
    const xs = big[0].map(c => c[0]), ys = big[0].map(c => c[1]);
    Object.assign(a, { name: named.zh, hk: HK[a.id], ja: named.ja, en: named.en, lx: r1(lx), ly: r1(ly),
      w: r1(Math.max(...xs) - Math.min(...xs)), h: r1(Math.max(...ys) - Math.min(...ys)) });
    if (HIT[f.id]) a.hit = HIT[f.id];
  }
  areas.push(a);
}
areas.sort((a, b) => a.id.localeCompare(b.id));

const sets = Object.fromEntries(Object.entries(SETS).map(([k, [list, win]]) => {
  let view = null;
  if (win) { const [x0, y0] = proj([win[0], win[3]]), [x1, y1] = proj([win[2], win[1]]); view = [r1(Math.max(x0, 0)), r1(Math.max(y0, 0)), r1(Math.min(x1, W) - Math.max(x0, 0)), r1(Math.min(y1, H) - Math.max(y0, 0))]; }
  return [k, { ids: list, view }];
}));

const out = {
  id: 'world', w: W, h: H, insets: [], areas, sets,
  groups: [
    { en: 'Asia', zh: '亞洲', ja: 'アジア' }, { en: 'Europe', zh: '歐洲', ja: 'ヨーロッパ' }, { en: 'Africa', zh: '非洲', ja: 'アフリカ' },
    { en: 'North America', zh: '北美洲', ja: '北アメリカ' }, { en: 'South America', zh: '南美洲', ja: '南アメリカ' }, { en: 'Oceania', zh: '大洋洲', ja: 'オセアニア' },
  ],
  source: 'Natural Earth 1:50m Admin 0 - Countries, version 5.1.1 (public domain)',
};
fs.writeFileSync('../world.json', JSON.stringify(out));
console.log('world.json bytes', fs.statSync('../world.json').size, 'W', W, 'H', H, 'areas', areas.length, 'named', areas.filter(a => a.name).length);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 1.6}" height="${H * 1.6}"><rect width="100%" height="100%" fill="#bcd"/>` +
  areas.map(a => `<path d="${a.d}" fill="${a.name ? `hsl(${a.group * 60},45%,78%)` : '#e4e4e4'}" stroke="#555" stroke-width=".25"/>`).join('') +
  Object.values(sets).filter(s => s.view).map(s => `<rect x="${s.view[0]}" y="${s.view[1]}" width="${s.view[2]}" height="${s.view[3]}" fill="none" stroke="#c00" stroke-dasharray="4 3" stroke-width=".6"/>`).join('') +
  areas.filter(a => a.name).map(a => `<circle cx="${a.lx}" cy="${a.ly}" r="${a.hit || 0.9}" fill="${a.hit ? 'none' : 'red'}" stroke="red" stroke-width=".3"/><text x="${a.lx}" y="${a.ly - 1.5}" font-size="4.5" text-anchor="middle">${a.name}</text>`).join('') + '</svg>';
fs.mkdirSync('preview', { recursive: true });
fs.writeFileSync('preview/world.svg', svg);
