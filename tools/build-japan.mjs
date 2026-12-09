// Run from tools/: node build-japan.mjs  -> writes ../japan.json and preview/japan.svg
// Builds japan.json for the game from jpn-atlas (GSI Global Map Japan, pre-projected planar coords).
import fs from 'fs';
import * as topo from 'topojson-client';
import * as simp from 'topojson-simplify';
import { geoPath, geoTransform } from 'd3-geo';
import polylabel from 'polylabel';

let t = JSON.parse(fs.readFileSync('node_modules/jpn-atlas/japan/japan.json'));
t = simp.presimplify(t);
t = simp.simplify(t, +(process.argv[2] || 0.05));
const fc = topo.feature(t, t.objects.prefectures);
const fullPath = geoPath();

// crop of the main map (planar units of the source)
const CROP = { x: 120, y: 4, w: 536, h: 590 };
// Okinawa inset: source window and destination box (in crop units)
const OKI_SRC = { x: 114, y: 550, w: 56, h: 42 };
const OKI_K = 2.1;
const INSET = { x: 16, y: 16, w: OKI_SRC.w * OKI_K + 16, h: OKI_SRC.h * OKI_K + 16 };

const P = [
  ['01', '北海道', 'ほっかいどう', 'Hokkaido', 0], ['02', '青森県', 'あおもりけん', 'Aomori', 1], ['03', '岩手県', 'いわてけん', 'Iwate', 1],
  ['04', '宮城県', 'みやぎけん', 'Miyagi', 1], ['05', '秋田県', 'あきたけん', 'Akita', 1], ['06', '山形県', 'やまがたけん', 'Yamagata', 1],
  ['07', '福島県', 'ふくしまけん', 'Fukushima', 1], ['08', '茨城県', 'いばらきけん', 'Ibaraki', 2], ['09', '栃木県', 'とちぎけん', 'Tochigi', 2],
  ['10', '群馬県', 'ぐんまけん', 'Gunma', 2], ['11', '埼玉県', 'さいたまけん', 'Saitama', 2], ['12', '千葉県', 'ちばけん', 'Chiba', 2],
  ['13', '東京都', 'とうきょうと', 'Tokyo', 2], ['14', '神奈川県', 'かながわけん', 'Kanagawa', 2], ['15', '新潟県', 'にいがたけん', 'Niigata', 3],
  ['16', '富山県', 'とやまけん', 'Toyama', 3], ['17', '石川県', 'いしかわけん', 'Ishikawa', 3], ['18', '福井県', 'ふくいけん', 'Fukui', 3],
  ['19', '山梨県', 'やまなしけん', 'Yamanashi', 3], ['20', '長野県', 'ながのけん', 'Nagano', 3], ['21', '岐阜県', 'ぎふけん', 'Gifu', 3],
  ['22', '静岡県', 'しずおかけん', 'Shizuoka', 3], ['23', '愛知県', 'あいちけん', 'Aichi', 3], ['24', '三重県', 'みえけん', 'Mie', 4],
  ['25', '滋賀県', 'しがけん', 'Shiga', 4], ['26', '京都府', 'きょうとふ', 'Kyoto', 4], ['27', '大阪府', 'おおさかふ', 'Osaka', 4],
  ['28', '兵庫県', 'ひょうごけん', 'Hyogo', 4], ['29', '奈良県', 'ならけん', 'Nara', 4], ['30', '和歌山県', 'わかやまけん', 'Wakayama', 4],
  ['31', '鳥取県', 'とっとりけん', 'Tottori', 5], ['32', '島根県', 'しまねけん', 'Shimane', 5], ['33', '岡山県', 'おかやまけん', 'Okayama', 5],
  ['34', '広島県', 'ひろしまけん', 'Hiroshima', 5], ['35', '山口県', 'やまぐちけん', 'Yamaguchi', 5], ['36', '徳島県', 'とくしまけん', 'Tokushima', 6],
  ['37', '香川県', 'かがわけん', 'Kagawa', 6], ['38', '愛媛県', 'えひめけん', 'Ehime', 6], ['39', '高知県', 'こうちけん', 'Kochi', 6],
  ['40', '福岡県', 'ふくおかけん', 'Fukuoka', 7], ['41', '佐賀県', 'さがけん', 'Saga', 7], ['42', '長崎県', 'ながさきけん', 'Nagasaki', 7],
  ['43', '熊本県', 'くまもとけん', 'Kumamoto', 7], ['44', '大分県', 'おおいたけん', 'Oita', 7], ['45', '宮崎県', 'みやざきけん', 'Miyazaki', 7],
  ['46', '鹿児島県', 'かごしまけん', 'Kagoshima', 7], ['47', '沖縄県', 'おきなわけん', 'Okinawa', 7],
];

const keep = (id, b, a) => {
  const [[x0, y0], [x1, y1]] = b;
  if (id === '47') return x0 > OKI_SRC.x && x1 < OKI_SRC.x + OKI_SRC.w && y0 > OKI_SRC.y && y1 < OKI_SRC.y + OKI_SRC.h && a > 0.05;
  if (id === '13' && y0 > 420) return false; // Ogasawara
  if (y1 > CROP.y + CROP.h || x0 < CROP.x || x1 > CROP.x + CROP.w) return false; // far islands (Ogasawara, Amami...)
  return a > 0.12;
};
const r1 = v => Math.round(v * 10) / 10;
const toMain = (x, y) => [x - CROP.x, y - CROP.y];
const toOki = (x, y) => [INSET.x + 8 + (x - OKI_SRC.x) * OKI_K, INSET.y + 8 + (y - OKI_SRC.y) * OKI_K];

const areas = fc.features.map(f => {
  const id = f.id;
  const polys = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)
    .map(c => ({ c, g: { type: 'Polygon', coordinates: c } }))
    .filter(p => keep(id, fullPath.bounds(p.g), fullPath.area(p.g)));
  if (!polys.length) throw new Error('no polys for ' + id);
  const tf = toMain;
  const proj = geoTransform({ point(x, y) { this.stream.point(...tf(x, y)); } });
  const path = geoPath(proj).digits(1);
  const d = path({ type: 'MultiPolygon', coordinates: polys.map(p => p.c) });
  const big = polys.reduce((m, p) => (fullPath.area(p.g) > fullPath.area(m.g) ? p : m));
  const ring = big.c[0].map(([x, y]) => tf(x, y));
  const [lx, ly] = polylabel([ring], 0.5);
  const [[bx0, by0], [bx1, by1]] = path.bounds(big.g);
  const [, name, kana, romaji, group] = P.find(p => p[0] === id);
  const extra = id === '47' ? { hit: 16 } : {}; // bigger tap target for the small, isolated Okinawa
  return { id, name, kana, romaji, group, lx: r1(lx), ly: r1(ly), w: r1(bx1 - bx0), h: r1(by1 - by0), ...extra, d };
}).sort((a, b) => a.id.localeCompare(b.id));

const out = {
  id: 'japan',
  title: { en: 'Japan · 47 prefectures', zh: '日本 47 都道府縣', ja: '日本の都道府県' },
  w: CROP.w, h: CROP.h,
  insets: [],
  groups: [
    { en: 'Hokkaido', zh: '北海道', ja: '北海道' }, { en: 'Tohoku', zh: '東北', ja: '東北' }, { en: 'Kanto', zh: '關東', ja: '関東' },
    { en: 'Chubu', zh: '中部', ja: '中部' }, { en: 'Kinki', zh: '近畿', ja: '近畿' }, { en: 'Chugoku', zh: '中國', ja: '中国' },
    { en: 'Shikoku', zh: '四國', ja: '四国' }, { en: 'Kyushu & Okinawa', zh: '九州・沖繩', ja: '九州・沖縄' },
  ],
  source: 'Geospatial Information Authority of Japan, Global Map Japan (via jpn-atlas, BSD-3-Clause)',
  areas,
};
fs.writeFileSync('../japan.json', JSON.stringify(out));
console.log('japan.json bytes', fs.statSync('../japan.json').size);
// preview
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CROP.w} ${CROP.h}" width="${CROP.w * 2}" height="${CROP.h * 2}"><rect width="100%" height="100%" fill="#bcd"/>` +

  areas.map(a => `<path d="${a.d}" fill="hsl(${a.group * 45},50%,75%)" stroke="#333" stroke-width=".3"/>`).join('') +
  areas.map(a => `<circle cx="${a.lx}" cy="${a.ly}" r="1.2" fill="red"/><text x="${a.lx + 2}" y="${a.ly}" font-size="5">${+a.id}</text>`).join('') + '</svg>';
fs.mkdirSync('preview', { recursive: true });
fs.writeFileSync('preview/japan.svg', svg);
