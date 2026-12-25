# tools/ — rebuild the map data

The game reads `japan.json`, `hongkong.json`, `taiwan.json`, `taipei.json`, `world.json`, `usa.json` and `thumbs.json` from the repo root.
These scripts regenerate them from the source data. The site itself needs no build.

## Setup (once)

```sh
cd tools
npm install
git clone https://github.com/Paulkit/HKMap src/HKMap   # Hong Kong district boundaries (MIT)
# Official boundary of the 18 districts (Home Affairs Department via DATA.GOV.HK), used for some borders
mkdir -p src/hongkong
curl -o src/hongkong/hksar_18_district_boundary.json https://www.had.gov.hk/psi/hong-kong-administrative-boundaries/hksar_18_district_boundary.json
```

Taiwan: download the SHP zip of 直轄市、縣市界線(TWD97經緯度) from https://data.gov.tw/dataset/7442
in a browser (the download server may refuse scripts and some regions) and unzip it into `src/taiwan/`,
so that `src/taiwan/COUNTY_MOI_*.shp` exists.

Taipei Metro: download the station exits (CSV, https://data.gov.tw/dataset/128428) as `src/taipei/exits.csv`, and the SHP zip of
鄉鎮市區界線(TWD97經緯度) from https://data.gov.tw/dataset/7441 in a browser, and unzip it into `src/taipei/`,
so that `src/taipei/TOWN_MOI_*.shp` exists. Without it the script draws county borders only (from `src/taiwan/`).
Landmarks: download the JSON zip of 景點 - 觀光資訊資料庫 from https://data.gov.tw/dataset/7777 and unzip it into `src/taipei/attractions/`.
Rivers, in `src/taipei/rivers/`: the KML of 臺北市河流 (https://data.gov.tw/dataset/143899) as `taipei-city-rivers.kml`, and from
107年第2期經建版地形圖數值資料檔(比例尺十萬分之一；GIS資料格式) (https://maps.nlsc.gov.tw/pro/download.jsp, a zip inside a zip)
the files `9622/向量/WatrcrsA.*` and `9623/向量/WatrcrsA.*`, renamed to `9622-WatrcrsA.*` and `9623-WatrcrsA.*`.

World: download Natural Earth 1:50m Admin 0 - Countries (public domain) and unzip it into `src/world/`:

```sh
curl -L -o src/world/ne_50m_admin_0_countries.zip https://naciscdn.org/naturalearth/50m/cultural/ne_50m_admin_0_countries.zip
unzip src/world/ne_50m_admin_0_countries.zip -d src/world
```

USA: download the US Census Bureau state boundaries, 1:5,000,000 (public domain), and unzip them into `src/usa/`:

```sh
mkdir -p src/usa
curl -L -o src/usa/cb_2024_us_state_5m.zip https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_state_5m.zip
unzip src/usa/cb_2024_us_state_5m.zip -d src/usa
```

`node_modules/`, `src/` and `preview/` are git-ignored.

## Build

```sh
npm run japan      # -> ../japan.json     (+ preview/japan.svg)
npm run hongkong   # -> ../hongkong.json  (+ preview/hongkong.svg)
npm run taiwan     # -> ../taiwan.json    (+ preview/taiwan.svg)
npm run taipei     # -> ../taipei.json    (+ preview/taipei.svg)
npm run world      # -> ../world.json     (+ preview/world.svg)
npm run usa        # -> ../usa.json       (+ preview/usa.svg)
npm run thumbs     # -> ../thumbs.json    (run after the map files above)
npm run pages      # -> link previews: ../<map>/index.html, ../og/*.jpg, ../og-image.jpg, ../img/*.webp
npm run build      # all of them
```

Open the `preview/*.svg` files in a browser to check shapes, label points and lines.
Running the scripts unchanged reproduces the committed JSON files byte for byte.

## Smoke test

`smoke-test.html` checks the game in the browser, with no install. Serve the repo root and open it:

```sh
python -m http.server 8000      # from the repo root (python3 on macOS / Linux)
# then open http://localhost:8000/tools/smoke-test.html and press Run
# (or open .../smoke-test.html#run to start at once)
```

It loads `index.html` in a frame and checks: the home page in zh / hk / ja / en, every mode of every
map played to the results screen with all answers right (MTR: the first line and all lines),
practising the missed places in every mode, the quick quiz on every map (areas and stations), the questions about Japan, Taiwan and the districts of Hong Kong (`japan-quiz.json`, `taiwan-quiz.json`, `hongkong-quiz.json`), the daily challenge with names and with questions (the test sets the game's clock itself), keyboard play on the map, no requests to other servers, no sideways scroll at 390 px, and no
errors in the console. Saved languages, options and best scores are put back afterwards.

## Changing the quiz questions

The daily challenge picks its questions from the `*-quiz.json` files by date (`dailyQs` in `index.html`), without a server.
Adding or removing questions, or changing an `id`, an answer `a` or a level `lv`, can change the puzzle of the current day and of earlier
days. Push such a change on a day whose challenge is the world or the USA, so that everyone keeps the same puzzle.
Changing only the wording or the picture `p` is safe on any day.
`p` is the small picture shown with the answer; its names are the keys of `CLIP` in `index.html`.

## What each script does

### build-japan.mjs
- Source: `jpn-atlas` (GSI Global Map Japan, already projected to plane coordinates).
- Simplifies (`node build-japan.mjs 0.05`; bigger = coarser), crops to the main islands,
  keeps Okinawa main island and Amami in their true positions, drops Ogasawara, Daito,
  Miyako and Yaeyama.
- Adds names, kana, romaji and region groups, label points (polylabel) and a larger tap
  target for Okinawa (`hit`).

### build-hongkong.mjs
- Districts: HKMap by Paul Chu, merged per district, reprojected (Mercator, 600 px wide),
  with a hand-drawn outline for the Penny's Bay reclamation (missing in the source).
- Some borders come from the official boundary: Victoria Park and Tin Hau belong to Wan Chai (since 2016),
  the north of Penny's Bay to Tsuen Wan, and the whole lines Kowloon City / Yau Tsim Mong and Kwai Tsing / Tsuen Wan. The official districts include the sea, so do not use them whole.
- Stations: `data/mtr-stations.json` — names and WGS84 coordinates of the 98 heavy-rail
  stations (coordinates originally from Lands Department iGeoCom via DATA.GOV.HK).
- Lines: the `L(...)` list sets each line's colour and station order. Branches are extra
  segments (e.g. `'TKO LHP'`). The script fails if a station is missing or unused.
- Landmarks: the `LM` list (name, English, lat, lng, type). Types: `m` mountain, `s` sight,
  `w` water, `x` outside Hong Kong. Do not add a landmark that shares a station's name.
  Those in `PIC` are drawn with a picture; `NAMELESS` are pictures only, for places whose name is a station's.

### build-taiwan.mjs
- Source: Ministry of the Interior (NLSC) county boundaries, data.gov.tw dataset 7442
  (Open Government Data License v1.0), read from the shapefile with `shapefile`.
- Simplifies (`node build-taiwan.mjs 5e-6`; bigger = coarser) and reprojects (Mercator).
  Taiwan, Penghu and the small islands nearby (Green Island, Orchid Island, Liuqiu, Guishan)
  keep their true places; Kinmen and Matsu go into boxes at the top left (`INSETS`).
  Wuqiu, Dongsha, Taiping and other far islands are left out.
- Adds region groups (north, central, south, east, outlying islands), label points (polylabel)
  and a larger tap target (`hit`) for Penghu, Kinmen and Matsu.

### build-world.mjs
- Source: Natural Earth 1:50m Admin 0 - Countries (public domain), read with `shapefile`.
- Simplifies (`node build-world.mjs 0.06`; bigger = coarser) and reprojects with Web Mercator
  (as on Google Maps), cut at 57°S and 78°N. Antarctica is left out; Somaliland and Northern Cyprus
  are merged into Somalia and Cyprus (`MERGE`). Small asked countries (Singapore, Hong Kong) keep
  their full outline, and very small countries that are never asked are dropped.
- `C` lists the asked countries with zh / ja / en names (following Google Maps' wording);
  `SETS` lists which of them each game asks (basic, expert, one per continent) and the
  lng/lat window the map opens on for a continent. Countries outside a set are shown in grey.
- Adds continent groups, label points (polylabel) and a larger tap target (`HIT`) for the
  countries too small to tap at the world view.

### build-usa.mjs
- Source: US Census Bureau cartographic boundary file, states, 1:5,000,000 (public domain).
- Simplifies (`node build-usa.mjs 0.003`; bigger = coarser). The 48 states and D.C. use the Albers
  projection; Alaska, Hawaii and the 5 inhabited territories go into boxes along the bottom,
  each at its own scale (`INSETS`). Far, mostly uninhabited islands are left out (`keep`).
- `C` lists the 50 states, then D.C. and the territories, with zh / ja / en names and the Hong Kong
  Chinese name where it differs. Sets: `basic` (50 states) and `expert` (all 56).

### build-thumbs.mjs
- Unions and heavily simplifies each map for the home page cards, plus MTR lines.

### build-pages.mjs
- Everything a link preview (Facebook, LINE, X...) needs, built from `SITE` and `MAPS` in `../index.html`:
  the preview tags in the <head> of `index.html`, a small page `../<map id>/index.html` per map
  (its own preview, then a jump to `../#<map id>`; share links point there), and the 1200x630 JPEG
  images drawn by `og.html` and saved with headless Edge or Chrome (`BROWSER=path` to pick one).
- A map with texts in `pages-text.mjs` gets real pages for search engines instead of the jump, one per language
  (`../<map id>/` for Taiwan, `../hk/<map id>/`, `../ja/<map id>/`, `../en/<map id>/`), and they are listed in `../sitemap.xml`. Languages are the `LANGS` list there.
- `node build-pages.mjs --no-images` writes the pages only, without a browser.
- The cover background is `cover-bg.jpg` (1200x630, AI-generated, see `../THIRD_PARTY_NOTICES.md`);
  keep the right third calm, because the logo and titles are drawn there.
- It also saves the pictures of the game itself: `../img/hero.webp` (home banner, from `cover-bg.jpg`) and
  `../img/<map id>.webp` (cards and menus, from `art/<map id>.jpg`, 4:3). A new map needs its own picture in `art/`.
- No extra packages: it serves the repo itself on a free local port while it takes the screenshots.

## Moving the site to another address
1. Change `SITE` in `index.html` (it also decides where visitor counts and feedback are sent from).
2. `npm run pages`, then commit `index.html`, the map folders (also in `ja/` and `en/`), `sitemap.xml`, `og/` and `og-image.jpg`.
3. If the GoatCounter site or the feedback form should change too, they are `GC_ON` / `FORM` in `index.html`.

## Adding a new region
1. Find boundary data with a license that allows commercial use; add it to
   `THIRD_PARTY_NOTICES.md`.
2. Write `build-<region>.mjs` producing `{ id, w, h, insets, areas: [{ id, name, en, group,
   lx, ly, w, h, d }] }` (see the existing files), output `../<region>.json`.
3. Add it to `build-thumbs.mjs` and to `MAPS` in `index.html` (titles, lead, noun, credit,
   modes) in zh / hk / ja / en (hk may be left out in `MAPS` where it is the same as zh), then run `npm run thumbs` and `npm run pages`.
