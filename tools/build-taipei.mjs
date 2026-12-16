// Run from tools/: node build-taipei.mjs  -> writes ../taipei.json and preview/taipei.svg
// Needs these sources first (see README.md):
// - src/taipei/exits.csv: data.gov.tw dataset 128428 (臺北捷運車站出入口座標), Taipei Rapid Transit Corporation
// - src/taipei/TOWN_MOI_*.shp: data.gov.tw dataset 7441 (鄉鎮市區界線(TWD97經緯度)), Ministry of the Interior, NLSC
// - src/taipei/attractions/AttractionList.json: data.gov.tw dataset 7777 (景點 - 觀光資訊資料庫), Tourism Administration
// - src/taipei/rivers/taipei-city-rivers.kml: data.gov.tw dataset 143899 (臺北市河流), Taipei City Hydraulic Engineering Office
// - src/taipei/rivers/9622-WatrcrsA.*, 9623-WatrcrsA.*: 1:100,000 topographic map (經建版地形圖), NLSC: the rivers west of 121.5 E
// All: Open Government Data License v1.0.
// Builds taipei.json: 119 Taipei Metro stations on 6 lines (incl. the Circular line) over the districts around them.
// The Airport MRT, the Sanying line and the light rail lines have other operators and are not in the source: left out.
import fs from 'fs';
import * as shapefile from 'shapefile';
import { topology } from 'topojson-server';
import * as topo from 'topojson-client';
import * as simp from 'topojson-simplify';
import { geoMercator, geoPath, geoTransform } from 'd3-geo';
import pc from 'polygon-clipping';
import polylabel from 'polylabel';

// id = station number on one of its lines; names as written in exits.csv
const ST = `BR01 動物園 Taipei Zoo|BR02 木柵 Muzha|BR03 萬芳社區 Wanfang Community|BR04 萬芳醫院 Wanfang Hospital|BR05 辛亥 Xinhai|BR06 麟光 Linguang|BR07 六張犁 Liuzhangli|BR08 科技大樓 Technology Building|BR09 大安 Daan|BR10 忠孝復興 Zhongxiao Fuxing|BR11 南京復興 Nanjing Fuxing|BR12 中山國中 Zhongshan Junior High School|BR13 松山機場 Songshan Airport|BR14 大直 Dazhi|BR15 劍南路 Jiannan Rd.|BR16 西湖 Xihu|BR17 港墘 Gangqian|BR18 文德 Wende|BR19 內湖 Neihu|BR20 大湖公園 Dahu Park|BR21 葫洲 Huzhou|BR22 東湖 Donghu|BR23 南港軟體園區 Nangang Software Park|BR24 南港展覽館 Taipei Nangang Exhibition Center
R01 廣慈/奉天宮 Guangci/Fengtian Temple|R02 象山 Xiangshan|R03 台北101/世貿 Taipei 101/World Trade Center|R04 信義安和 Xinyi Anhe|R06 大安森林公園 Daan Park|R07 東門 Dongmen|R08 中正紀念堂 Chiang Kai-Shek Memorial Hall|R09 台大醫院 NTU Hospital|R10 台北車站 Taipei Main Station|R11 中山 Zhongshan|R12 雙連 Shuanglian|R13 民權西路 Minquan W. Rd.|R14 圓山 Yuanshan|R15 劍潭 Jiantan|R16 士林 Shilin|R17 芝山 Zhishan|R18 明德 Mingde|R19 石牌 Shipai|R20 唭哩岸 Qilian|R21 奇岩 Qiyan|R22 北投 Beitou|R22A 新北投 Xinbeitou|R23 復興崗 Fuxinggang|R24 忠義 Zhongyi|R25 關渡 Guandu|R26 竹圍 Zhuwei|R27 紅樹林 Hongshulin|R28 淡水 Tamsui
G01 新店 Xindian|G02 新店區公所 Xindian District Office|G03 七張 Qizhang|G03A 小碧潭 Xiaobitan|G04 大坪林 Dapinglin|G05 景美 Jingmei|G06 萬隆 Wanlong|G07 公館 Gongguan|G08 台電大樓 Taipower Building|G09 古亭 Guting|G11 小南門 Xiaonanmen|G12 西門 Ximen|G13 北門 Beimen|G15 松江南京 Songjiang Nanjing|G17 台北小巨蛋 Taipei Arena|G18 南京三民 Nanjing Sanmin|G19 松山 Songshan
O01 南勢角 Nanshijiao|O02 景安 Jingan|O03 永安市場 Yongan Market|O04 頂溪 Dingxi|O07 忠孝新生 Zhongxiao Xinsheng|O09 行天宮 Xingtian Temple|O10 中山國小 Zhongshan Elementary School|O12 大橋頭 Daqiaotou|O13 台北橋 Taipei Bridge|O14 菜寮 Cailiao|O15 三重 Sanchong|O16 先嗇宮 Xianse Temple|O17 頭前庄 Touqianzhuang|O18 新莊 Xinzhuang|O19 輔大 Fu Jen University|O20 丹鳳 Danfeng|O21 迴龍 Huilong|O50 三重國小 Sanchong Elementary School|O51 三和國中 Sanhe Junior High School|O52 徐匯中學 St. Ignatius High School|O53 三民高中 Sanmin Senior High School|O54 蘆洲 Luzhou
BL01 頂埔 Dingpu|BL02 永寧 Yongning|BL03 土城 Tucheng|BL04 海山 Haishan|BL05 亞東醫院 Far Eastern Hospital|BL06 府中 Fuzhong|BL07 板橋 Banqiao|BL08 新埔 Xinpu|BL09 江子翠 Jiangzicui|BL10 龍山寺 Longshan Temple|BL13 善導寺 Shandao Temple|BL16 忠孝敦化 Zhongxiao Dunhua|BL17 國父紀念館 Sun Yat-Sen Memorial Hall|BL18 市政府 Taipei City Hall|BL19 永春 Yongchun|BL20 後山埤 Houshanpi|BL21 昆陽 Kunyang|BL22 南港 Nangang
Y08 十四張 Shisizhang|Y09 秀朗橋 Xiulang Bridge|Y10 景平 Jingping|Y12 中和 Zhonghe|Y13 橋和 Qiaohe|Y14 中原 Zhongyuan|Y15 板新 Banxin|Y17 新埔民生 Xinpu Minsheng|Y19 幸福 Xingfu|Y20 新北產業園區 New Taipei Industrial Park`
  .split(/[|\n]/).map(s => { const [, id, zh, en] = s.match(/^(\S+) (\S+) (.+)$/); return { id, zh, en }; });

const L = (id, zh, en, color, ...segs) => ({ id, name: zh, en, color, segs: segs.map(s => s.split(' ')) });
const lines = [
  L('BR', '文湖線', 'Brown Line', '#c48c31', 'BR01 BR02 BR03 BR04 BR05 BR06 BR07 BR08 BR09 BR10 BR11 BR12 BR13 BR14 BR15 BR16 BR17 BR18 BR19 BR20 BR21 BR22 BR23 BR24'),
  L('R', '淡水信義線', 'Red Line', '#e3002c', 'R01 R02 R03 R04 BR09 R06 R07 R08 R09 R10 R11 R12 R13 R14 R15 R16 R17 R18 R19 R20 R21 R22 R23 R24 R25 R26 R27 R28', 'R22 R22A'),
  L('G', '松山新店線', 'Green Line', '#008659', 'G01 G02 G03 G04 G05 G06 G07 G08 G09 R08 G11 G12 G13 R11 G15 BR11 G17 G18 G19', 'G03 G03A'),
  L('O', '中和新蘆線', 'Orange Line', '#f8b61c', 'O01 O02 O03 O04 G09 R07 O07 G15 O09 O10 R13 O12 O13 O14 O15 O16 O17 O18 O19 O20 O21', 'O12 O50 O51 O52 O53 O54'),
  L('BL', '板南線', 'Blue Line', '#0070bd', 'BL01 BL02 BL03 BL04 BL05 BL06 BL07 BL08 BL09 BL10 G12 R10 BL13 O07 BR10 BL16 BL17 BL18 BL19 BL20 BL21 BL22 BR24'),
  L('Y', '環狀線', 'Circular Line', '#fedb00', 'G04 Y08 Y09 Y10 O02 Y12 Y13 Y14 Y15 BL07 Y17 O17 Y19 Y20'),
];
{
  const ids = new Set(ST.map(s => s.id)), used = new Set(lines.flatMap(l => l.segs.flat()));
  for (const i of used) if (!ids.has(i)) throw new Error('missing station ' + i);
  if (used.size !== ST.length || ids.size !== ST.length) throw new Error('unused or double station');
}

// position of a station = the middle of its exits
const exits = {};
for (const row of new TextDecoder('big5').decode(fs.readFileSync('src/taipei/exits.csv')).trim().split(/\r?\n/).slice(1)) {
  const [, name, , lng, lat] = row.split(',');
  const st = name.replace(/站?出口.*$/, '').replace(/站M\d+$/, '站').replace(/(?<!車)站$/, '');
  (exits[st] = exits[st] || []).push([+lng, +lat]);
}
const mid = v => (Math.min(...v) + Math.max(...v)) / 2;
const lngLat = s => {
  const e = exits[s.zh]; if (!e) throw new Error('no exits for ' + s.zh);
  return [mid(e.map(c => c[0])), mid(e.map(c => c[1]))];
};
for (const n of Object.keys(exits)) if (!ST.some(s => s.zh === n)) throw new Error('station not on a line: ' + n);

// background: the districts of Taipei, New Taipei and Keelung, with Taoyuan and Yilan cut off at the frame
const near = ['臺北市', '新北市', '基隆市'], cut = ['桃園市', '宜蘭縣'];
const dir = fs.readdirSync('src/taipei'), town = dir.find(f => /^TOWN_MOI_.*\.shp$/i.test(f));
// without the district file: county borders from src/taiwan, good enough to check the stations
const shp = town ? 'src/taipei/' + town : 'src/taiwan/' + fs.readdirSync('src/taiwan').find(f => /^COUNTY_MOI_.*\.shp$/i.test(f));
if (!town) console.warn('NOTE: src/taipei/TOWN_MOI_*.shp not found, drawing county borders only');
const raw = await shapefile.read(shp, shp.replace(/\.shp$/i, '.dbf'), { encoding: 'utf-8' });
const polysOf = g => g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
const feats = raw.features.filter(f => [...near, ...cut].includes(f.properties.COUNTYNAME)).map(f => ({
  type: 'Feature', id: f.properties.TOWNID || f.properties.COUNTYID, properties: f.properties,
  geometry: { type: 'MultiPolygon', coordinates: polysOf(f.geometry).filter(p => p[0][0][0] < 122.1 && p[0][0][1] > 24.5) },
}));
let tp = topology({ c: { type: 'FeatureCollection', features: feats } }, 1e5);
tp = simp.simplify(simp.presimplify(tp), +(process.argv[2] || 5e-7));
const fc = topo.feature(tp, tp.objects.c);
const W = 600, main = { type: 'FeatureCollection', features: fc.features.filter(f => near.includes(f.properties.COUNTYNAME)) };
const pts = main.features.flatMap(f => polysOf(f.geometry).flat(2));
const proj = geoMercator().fitExtent([[6, 6], [W - 6, 1e4]], { type: 'MultiPoint', coordinates: pts });
const ys = pts.map(c => proj(c)[1]), top = Math.min(...ys) - 6;
{ const [tx, ty] = proj.translate(); proj.translate([tx, ty - top]); }
const H = Math.ceil(Math.max(...ys) - top + 6);

const r1 = v => Math.round(v * 10) / 10;
const ringArea = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(a / 2); };
const frame = [[[0, 0], [W, 0], [W, H], [0, H], [0, 0]]];
const path = geoPath(geoTransform({ point(x, y) { this.stream.point(x, y); } })).digits(1);
const areas = fc.features.map(f => {
  let polys = polysOf(f.geometry).map(p => p.map(r => r.map(c => proj(c))));
  if (cut.includes(f.properties.COUNTYNAME)) polys = pc.intersection(polys, frame);
  polys = polys.filter(p => ringArea(p[0]) > 0.6);
  if (!polys.length) return null;
  const big = polys.reduce((m, p) => ringArea(p[0]) > ringArea(m[0]) ? p : m), [lx, ly] = polylabel(big, 0.5);
  const p = f.properties;
  return { id: f.id, name: (p.TOWNNAME || p.COUNTYNAME).replace(/臺/g, '台'), en: p.TOWNENG || p.COUNTYENG, group: near.includes(p.COUNTYNAME) ? near.indexOf(p.COUNTYNAME) : 3,
    lx: r1(lx), ly: r1(ly), d: path({ type: 'MultiPolygon', coordinates: polys }) };
}).filter(Boolean).sort((a, b) => a.id.localeCompare(b.id));
const points = ST.map(s => { const [x, y] = proj(lngLat(s)); return { id: s.id, name: s.zh, en: s.en, x: r1(x), y: r1(y) }; });

// Landmarks: [icon (symbol lm-<icon> in ../index.html), z, name in the source, our name, English].
// A landmark whose name would give a station away (台北101, 龍山寺...) has no name here: the game shows the picture only.
// z 1: always shown if there is room; z 2: only when zoomed in
const LM = [
  ['tower', 1, '台北101'], ['temple', 1, '艋舺龍山寺'], ['memorial', 1, '國立中正紀念堂'], ['hotel', 1, '圓山大飯店'], ['plane', 1, '臺北松山機場觀景台'],
  ['spring', 1, '北投溫泉博物館'], ['hangbridge', 1, '碧潭吊橋'], ['hall', 2, '國立國父紀念館'], ['market', 2, '士林觀光夜市'],
  ['palace', 1, '國立故宮博物院', '故宮', 'National Palace Museum'], ['mountain', 1, '陽明山國家公園', '陽明山', 'Yangmingshan'],
  ['gondola', 1, '貓空樟樹步道', '貓空', 'Maokong'], ['ferris', 1, '美麗華百樂園', '美麗華', 'Miramar'], ['garden', 1, '林本源園邸', '林家花園', 'Lin Family Garden'],
  ['sailbridge', 1, '淡水漁人碼頭(淡二漁港)', '漁人碼頭', "Fisherman's Wharf"], ['boat', 1, '八里(渡船頭)老街', '八里', 'Bali'],
  ['temple', 1, '烘爐地南山福德宮', '烘爐地', 'Hongludi'], ['temple', 1, '承天禪寺步道', '承天禪寺', 'Chengtian Temple'], ['shops', 1, '深坑老街', '深坑老街', 'Shenkeng Old Street'],
  ['office', 2, '中華民國總統府', '總統府', 'Presidential Office'], ['market', 2, '饒河街觀光夜市', '饒河夜市', 'Raohe Night Market'], ['market', 2, '寧夏觀光夜市', '寧夏夜市', 'Ningxia Night Market'],
  ['market', 2, '臨江街觀光夜市', '臨江夜市', 'Linjiang Night Market'], ['shops', 2, '大稻埕街區_迪化街店屋', '大稻埕', 'Dadaocheng'], ['factory', 2, '華山1914文化創意產業園區', '華山文創', 'Huashan 1914'],
  ['temple', 2, '指南宮', '指南宮', 'Zhinan Temple'], ['fort', 2, '紅毛城園區(新北市立淡水古蹟博物館)', '紅毛城', 'Fort San Domingo'], ['coaster', 2, '臺北市立兒童新樂園', '兒童新樂園', 'Amusement Park'],
  ['house', 2, '信義公民會館暨眷村文化公園_四四南村', '四四南村', 'Sisi South Village'], ['tree', 2, '大佳河濱公園', '大佳河濱公園', 'Dajia Riverside Park'],
  ['tree', 2, '新北大都會公園 (二重疏洪道河濱公園)', '大都會公園', 'Metropolitan Park'], ['dome', 2, '臺北大巨蛋', '大巨蛋', 'Taipei Dome'],
];
const sights = JSON.parse(fs.readFileSync('src/taipei/attractions/AttractionList.json', 'utf8').replace(/^\uFEFF/, '')).Attractions;
const landmarks = LM.map(([icon, z, src, name = '', en = '']) => {
  const a = sights.find(x => x.AttractionName === src); if (!a) throw new Error('landmark not in the source: ' + src);
  for (const p of ST) if (name && (name.includes(p.zh) || p.zh.includes(name) || en.toLowerCase() === p.en.toLowerCase())) throw new Error(`landmark ${name} gives station ${p.zh} away`);
  const [x, y] = proj([+a.PositionLon, +a.PositionLat]); return { name, en, x: r1(x), y: r1(y), t: 'i', icon, z };
});

// Rivers as one shape. The city file ends at the city border; the topographic map has the rest (mouth of the Tamsui, Dahan River).
// Neither has the Xindian River above Jingmei, so it ends there.
let wet = [];
for (const sheet of ['9622', '9623']) {
  const f = `src/taipei/rivers/${sheet}-WatrcrsA`, r = await shapefile.read(f + '.shp', f + '.dbf', { encoding: 'utf-8' });
  for (const q of r.features) if (/^(淡水河|大漢溪|新店溪|基隆河)$/.test(Object.values(q.properties).find(v => /[河溪]$/.test(v)))) wet.push(...polysOf(q.geometry));
}
for (const m of fs.readFileSync('src/taipei/rivers/taipei-city-rivers.kml', 'utf8').matchAll(/<Polygon>[^]*?<\/Polygon>/g)) {
  const rings = [...m[0].matchAll(/<coordinates>([^<]*)/g)].map(c => c[1].trim().split(/\s+/).map(v => v.split(',').slice(0, 2).map(Number)));
  const [lng, lat] = rings[0][0];
  if (!(lng > 121.6 && lat > 25.03 && lat < 25.052)) wet.push(rings); // a brook in Nangang that joins nothing on our map
}
wet = pc.union(...wet.map(p => [p.map(r => r.map(c => proj(c)))]));
let wt = topology({ w: { type: 'MultiPolygon', coordinates: wet } }, 1e5);
wt = simp.simplify(simp.presimplify(wt), .01);
const water = path({ type: 'MultiPolygon', coordinates: topo.feature(wt, wt.objects.w).geometry.coordinates.filter(p => ringArea(p[0]) > .02) });
// river names: only those that do not contain the name of a station (not 淡水河, 新店溪, 景美溪)
for (const [name, en, lng, lat] of [['基隆河', 'Keelung River', 121.592, 25.067], ['大漢溪', 'Dahan River', 121.425, 24.995]]) {
  if (ST.some(p => name.includes(p.zh))) throw new Error(`river ${name} gives a station away`);
  const [x, y] = proj([lng, lat]); landmarks.unshift({ name, en, x: r1(x), y: r1(y), t: 'w' });
}

const out = { id: 'taipei', w: W, h: H, insets: [], areas, water, points, lines, landmarks,
  source: 'Taipei Rapid Transit Corporation, station exit coordinates; Ministry of the Interior (NLSC), boundaries; Tourism Administration, attractions; Taipei City Hydraulic Engineering Office and NLSC, rivers; Open Government Data License v1.0' };
fs.writeFileSync('../taipei.json', JSON.stringify(out));
console.log('taipei.json bytes', fs.statSync('../taipei.json').size, 'W', W, 'H', H, 'stations', points.length, 'areas', areas.length);

// preview: the part with stations, with names
const px = points.map(p => p.x), py = points.map(p => p.y), x0 = Math.min(...px) - 12, y0 = Math.min(...py) - 8, vw = Math.max(...px) - x0 + 14, vh = Math.max(...py) - y0 + 8;
const at = i => points.find(p => p.id === i);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${vw} ${vh}" width="${Math.round(vw * 9)}" height="${Math.round(vh * 9)}"><rect x="${x0}" y="${y0}" width="${vw}" height="${vh}" fill="#bcd"/>` +
  areas.map(a => `<path d="${a.d}" fill="hsl(${a.group * 70 + 40},35%,90%)" stroke="#888" stroke-width=".2"/>`).join('') + `<path d="${water}" fill="#bcd"/>` +
  lines.map(l => l.segs.map(s => `<polyline points="${s.map(i => at(i).x + ',' + at(i).y).join(' ')}" fill="none" stroke="${l.color}" stroke-width=".7"/>`).join('')).join('') +
  points.map(p => `<circle cx="${p.x}" cy="${p.y}" r=".7" fill="#fff" stroke="#000" stroke-width=".2"/><text x="${p.x + 1}" y="${p.y + .6}" font-size="1.7" font-family="sans-serif">${p.name}</text>`).join('') +
  landmarks.map(l => `<path d="M${l.x} ${l.y - 1}l1 2h-2z" fill="#c33"/><text x="${l.x + 1}" y="${l.y + .6}" font-size="1.6" fill="#a22" font-family="sans-serif">${l.name || l.icon}</text>`).join('') + '</svg>';
fs.mkdirSync('preview', { recursive: true });
fs.writeFileSync('preview/taipei.svg', svg);
