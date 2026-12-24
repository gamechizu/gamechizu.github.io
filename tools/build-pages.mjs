// Run from tools/: node build-pages.mjs          (add --no-images to leave the pictures as they are)
// Writes everything a link preview needs, all from the site address SITE in ../index.html:
//   - the preview tags in the <head> of ../index.html (between the "preview tags" comments)
//   - for each map with texts in pages-text.mjs: a real page per language, ../<map id>/, ../hk/<map id>/, ../ja/<map id>/, ../en/<map id>/
//   - for the other maps: ../<map id>/index.html, that map's preview, then a jump to ../#<map id>
//   - ../sitemap.xml: the home page and the real pages
//   - the preview images ../og-image.jpg and ../og/<map id>.jpg (1200x630 JPEG, small enough for WhatsApp),
//   - the game's own pictures ../img/hero.webp and ../img/<map id>.webp (from cover-bg.jpg and art/),
//     drawn by og.html and saved with a headless Edge or Chrome (set BROWSER=path to use another one)
// Run again after changing SITE, a map's title or lead, pages-text.mjs or thumbs.json.
import fs from 'fs';
import path from 'path';
import http from 'http';
import { spawn } from 'child_process';
import { LANGS, DEFAULT_LANG, UI, PAGES } from './pages-text.mjs';

const ROOT = path.resolve('..');
const indexFile = path.join(ROOT, 'index.html');
let src = fs.readFileSync(indexFile, 'utf8');
const SITE = src.match(/const SITE = '([^']+)';/)[1];
// MAPS is a plain object literal in the game script
const MAPS = new Function('return ' + src.match(/const MAPS = (\[[\s\S]*?\r?\n\]);/)[1])();
// as in the game: texts that are the same in both Chinese versions are written once, as zh
for (const o of MAPS) for (const k in o) if (o[k].zh) o[k].hk ??= o[k].zh;
const QUICK_N = +src.match(/const QUICK_N = (\d+)/)[1]; // questions in a quick quiz
const home = {};
for (const [, lang, name, lead] of src.matchAll(/(zh|ja|en):\{home:'([^']*)',homeLead:'([^']*)'/g)) home[lang] = { name, lead };

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// search: the description for search engines, if it is not the one of the preview
const tags = ({ title, desc, url, image }, search = desc) => [
  `<meta name="description" content="${esc(search)}">`,
  `<meta property="og:type" content="website">`,
  `<meta property="og:site_name" content="Chizu">`,
  `<meta property="og:title" content="${esc(title)}">`,
  `<meta property="og:description" content="${esc(desc)}">`,
  `<meta property="og:url" content="${esc(url)}">`,
  `<meta property="og:image" content="${esc(image)}">`,
  `<meta property="og:image:width" content="1200">`,
  `<meta property="og:image:height" content="630">`,
  `<meta name="twitter:card" content="summary_large_image">`];

// 1. home page tags (titles in Chinese and English; the image carries all three languages)
const homeDesc = `${home.zh.lead}（${MAPS.map(m => m.title.zh).join('、')}） ${home.en.lead}`;
const block = ['<!-- preview tags: written by tools/build-pages.mjs, do not edit by hand -->',
  ...tags({ title: `${home.zh.name} / ${home.en.name}`, desc: homeDesc, url: SITE, image: SITE + 'og-image.jpg' }),
  '<!-- /preview tags -->'].join('\r\n');
const re = /<!-- preview tags:[\s\S]*?<!-- \/preview tags -->/;
if (!re.test(src)) throw new Error('preview tags comments not found in index.html');
src = src.replace(re, block);
fs.writeFileSync(indexFile, src);

// 2a. real pages: plain HTML that search engines can read, one address per map and language
const pageDir = (m, l) => l.dir + m.id + '/';
const pageUrl = (m, l) => SITE + pageDir(m, l);
const CSS = `:root{color-scheme:light dark;--bg:light-dark(#cfe2ee,#0c1f31);--panel:light-dark(#fffdf8,#132a40);--ink:light-dark(#13263a,#e9f0f6);--muted:light-dark(#566879,#a2b5c8);--line:light-dark(#d6dfe7,#28445f);--link:light-dark(#b5301c,#ff9a85)}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.7 "M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Noto Sans JP",system-ui,sans-serif}
header{background:#16324f}
header div{max-width:760px;margin:auto;padding:8px 20px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 16px}
header a{color:#fff;text-decoration:none;display:inline-block;padding:8px 6px}
header .logo{font-weight:800;font-size:20px}
@media (max-width:480px){header nav{margin:0 -6px}header nav a{font-size:14px;padding:8px 6px}}
header [aria-current]{font-weight:800;text-decoration:underline;text-underline-offset:5px}
main{max-width:760px;margin:20px auto;background:var(--panel);border-radius:18px;overflow:hidden;padding:0 20px 24px}
.pic{display:block;width:calc(100% + 40px);height:auto;margin:0 -20px;aspect-ratio:5/2;object-fit:cover}
h1{font-size:clamp(24px,5vw,34px);line-height:1.3;margin:20px 0 8px}
h2{font-size:20px;margin:28px 0 8px}
h3{font-size:16px;margin:16px 0 4px}
p{margin:0 0 12px}
.play{display:inline-block;margin:8px 0;padding:14px 44px;border-radius:14px;background:#d93d26;color:#fff;font-size:20px;font-weight:800;text-decoration:none}
dt{font-weight:800}dd{margin:0 0 10px;color:var(--muted)}
ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px 8px}
.names li{border:1px solid var(--line);border-radius:10px;padding:4px 10px}
.names small{color:var(--muted);margin-inline-start:6px}
main a:not(.play){color:var(--link);display:inline-block;padding:6px 8px 6px 0}
footer{margin-top:24px;padding-top:12px;border-top:1px solid var(--line);color:var(--muted);font-size:13px}`;
function realPage(m, l) {
  const up = '../'.repeat(pageDir(m, l).split('/').length - 1), data = JSON.parse(fs.readFileSync(path.join(ROOT, m.file), 'utf8'));
  // maps with sets (world, usa) also draw places that are never asked
  const sets = data.sets || {}, inSet = new Set(Object.values(sets).flatMap(s => s.ids)), asked = data.areas.filter(a => !data.sets || inSet.has(a.id));
  const num = { n: asked.length, s: data.points?.length, l: data.lines?.length, basic: sets.basic?.ids.length, expert: sets.expert?.ids.length, q: QUICK_N };
  const fill = t => t.replace(/\{(\w+)\}/g, (_, k) => { if (!num[k]) throw new Error(`${m.id}: no number for {${k}}`); return num[k]; });
  const x = PAGES[m.id][l.key], ui = UI[l.key], item = PAGES[m.id].item[l.key] || PAGES[m.id].item.zh;
  // names in another language than the page are marked, so that the right glyphs and voice are used
  const same = code => code === l.code || code === 'zh-Hant' && l.code.startsWith('zh');
  const mark = (tag, [text, code]) => `<${tag}${same(code) ? '' : ` lang="${code}"`}>${esc(text)}</${tag}>`;
  const names = list => `<ul class="names">${list.map(a => { const [p, q] = item(a); return `<li>${same(p[1]) ? esc(p[0]) : mark('span', p)}${q ? mark('small', q) : ''}</li>`; }).join('')}</ul>`;
  // the page at the old address keeps its preview in two languages, because links shared before point there
  const og = l.dir ? { title: `${m.title[l.key]} | Chizu`, desc: m.lead[l.key] } : { title: `${m.title.zh} / ${m.title.en} | Chizu`, desc: `${m.lead.zh} ${m.lead.en}` };
  const others = MAPS.filter(o => o !== m).map(o => `<li><a href="${up}${PAGES[o.id] ? pageDir(o, l) : o.id + '/'}">${esc(o.title[l.key])}</a></li>`);
  return ['<!DOCTYPE html>', `<html lang="${l.code}">`, '<head>', '<!-- written by tools/build-pages.mjs, do not edit by hand -->', '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${esc(fill(x.title))} | Chizu</title>`,
    `<link rel="canonical" href="${esc(pageUrl(m, l))}">`,
    ...LANGS.flatMap(o => [o.code, o.also].filter(Boolean).map(c => `<link rel="alternate" hreflang="${c}" href="${esc(pageUrl(m, o))}">`)),
    `<link rel="alternate" hreflang="x-default" href="${esc(pageUrl(m, LANGS.find(o => o.key === DEFAULT_LANG)))}">`,
    ...tags({ ...og, url: pageUrl(m, l), image: SITE + 'og/' + m.id + '.jpg' }, fill(x.desc)),
    `<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">`,
    `<link rel="stylesheet" href="${up}fonts/fonts.css">`,
    `<style>`, ...CSS.split(/\r?\n/), `</style>`,
    '</head>', '<body>',
    `<header><div><a class="logo" href="${up}" aria-label="${esc(ui.home)}">Chizu</a>`,
    `<nav aria-label="${esc(ui.langs)}">${LANGS.map(o => `<a href="${up}${pageDir(m, o)}" hreflang="${o.code}" lang="${o.code}"${o === l ? ' aria-current="page"' : ''}>${o.label}</a>`).join('')}</nav></div></header>`,
    '<main>',
    `<img class="pic" src="${up}img/${m.id}.webp" alt="" width="800" height="600" style="object-position:50% ${m.artY}%">`,
    `<h1>${esc(fill(x.h1))}</h1>`,
    ...x.text.map(p => `<p>${esc(fill(p))}</p>`),
    `<a class="play" href="${up}#${m.id}">${esc(x.play)}</a>`,
    `<h2>${esc(ui.modes)}</h2>`,
    '<dl>', ...x.modes.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(fill(b))}</dd>`), '</dl>',
    ...(x.list ? [`<h2>${esc(fill(x.list))}</h2>`, ...data.groups.flatMap((g, i) => [`<h3>${esc(g[l.key] || g.zh)}</h3>`, names(asked.filter(a => a.group === i))])] : []),
    ...(x.lines ? [`<h2>${esc(fill(x.lines))}</h2>`, ...data.lines.flatMap(n => [`<h3>${l.key === 'en' ? esc(n.en) : esc(n.name)}</h3>`,
      names([...new Set(n.segs.flat())].map(id => data.points.find(p => p.id === id)))])] : []),
    `<h2>${esc(ui.others)}</h2>`, '<ul>', ...others, '</ul>',
    `<footer>${esc(m.credit[l.key])}</footer>`,
    '</main>', '</body>', '</html>', ''].join('\r\n');
}
const real = MAPS.filter(m => PAGES[m.id]);
for (const m of real) for (const l of LANGS) {
  fs.mkdirSync(path.join(ROOT, pageDir(m, l)), { recursive: true });
  fs.writeFileSync(path.join(ROOT, pageDir(m, l), 'index.html'), realPage(m, l));
}
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...[SITE, ...real.flatMap(m => LANGS.map(l => pageUrl(m, l)))].map(u => `<url><loc>${esc(u)}</loc></url>`), '</urlset>', ''].join('\r\n'));

// 2b. one small page for each of the other maps
for (const m of MAPS.filter(m => !PAGES[m.id])) {
  const t = m.title;
  const html = ['<!DOCTYPE html>', '<html lang="zh-Hant">', '<head>', '<meta charset="utf-8">',
    `<title>${esc(t.zh)} · ${esc(t.en)} | Chizu</title>`,
    `<link rel="canonical" href="${esc(SITE + m.id + '/')}">`,
    ...tags({ title: `${t.zh} / ${t.en} | Chizu`, desc: `${m.lead.zh} ${m.lead.en}`, url: SITE + m.id + '/', image: SITE + 'og/' + m.id + '.jpg' }),
    `<meta http-equiv="refresh" content="0; url=../#${m.id}">`,
    `<script>location.replace('../#${m.id}');</script>`,
    '</head>', '<body>',
    `<p><a href="../#${m.id}">${esc(t.zh)} · ${esc(t.ja)} · ${esc(t.en)}</a></p>`,
    '</body>', '</html>', ''].join('\r\n');
  fs.mkdirSync(path.join(ROOT, m.id), { recursive: true });
  fs.writeFileSync(path.join(ROOT, m.id, 'index.html'), html);
}

if (process.argv.includes('--no-images')) { console.log('pages written, pictures left as they are'); process.exit(); }

// 3. preview images: serve the repo on a local port and screenshot og.html
const browser = [process.env.BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && fs.existsSync(p));
if (!browser) throw new Error('no Edge or Chrome found: set BROWSER to its path');
const TYPES = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port, host = new URL(SITE).host + new URL(SITE).pathname.replace(/\/$/, '');
for (const d of ['og', 'img']) fs.mkdirSync(path.join(ROOT, d), { recursive: true });
const shots = [[path.join(ROOT, 'og-image.jpg'), { ids: MAPS.map(m => m.id).join(','), t1: home.zh.name.replace(/^Chizu\s*/, ''), t2: home.ja.name.replace(/^Chizu\s*/, ''), t3: home.en.name.replace(/^Chizu\s*(.)/, (_, c) => c.toUpperCase()) }],
  ...MAPS.map(m => [path.join(ROOT, 'og', m.id + '.jpg'), { ids: m.id, t1: m.title.zh, t2: m.title.ja, t3: m.title.en }]),
  // pictures for the game itself, as small WebP: the home banner and each map's illustration
  [path.join(ROOT, 'img', 'hero.webp'), { bare: 'cover-bg.jpg' }],
  ...MAPS.map(m => [path.join(ROOT, 'img', m.id + '.webp'), { bare: `art/${m.id}.jpg` }, 800, 600])];
// One browser for all shots, driven through its DevTools protocol (Node's own WebSocket, no packages),
// because only that way can it save JPEG; the command-line --screenshot always writes PNG.
const profile = path.join(path.resolve('preview'), 'browser-profile');
fs.rmSync(path.join(profile, 'DevToolsActivePort'), { force: true });
const proc = spawn(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
try {
  // the browser writes the port it picked into DevToolsActivePort
  let devPort;
  for (let i = 0; i < 80 && !devPort; i++) { await sleep(250); try { devPort = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(); } catch (e) {} }
  if (!devPort) throw new Error('the browser did not start');
  const target = (await (await fetch(`http://127.0.0.1:${devPort}/json/list`)).json()).find(t => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
  let id = 0; const waiting = {};
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && waiting[m.id]) { waiting[m.id](m); delete waiting[m.id]; } };
  const send = (method, params = {}) => new Promise((ok, fail) => { waiting[++id] = m => m.error ? fail(new Error(method + ': ' + m.error.message)) : ok(m.result); ws.send(JSON.stringify({ id, method, params })); });
  for (const [file, q, width = 1200, height = 630] of shots) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/tools/og.html?` + new URLSearchParams(q.bare ? q : { ...q, host }) });
    // og.html sets data-ready once the background, fonts and map card are in place
    let ready = false;
    for (let i = 0; i < 100 && !ready; i++) { await sleep(100); ready = (await send('Runtime.evaluate', { expression: 'document.body && document.body.dataset.ready === "1"', returnByValue: true })).result.value; }
    if (!ready) throw new Error('og.html did not finish drawing: ' + file);
    const shot = await send('Page.captureScreenshot', { ...(file.endsWith('.webp') ? { format: 'webp', quality: 78 } : { format: 'jpeg', quality: 86 }), clip: { x: 0, y: 0, width, height, scale: 1 } });
    fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
    console.log(path.relative(ROOT, file), fs.statSync(file).size, 'bytes');
  }
  // close the whole browser (all its helper processes), not just the window
  await send('Browser.close').catch(() => {});
  ws.close();
} finally { proc.kill(); server.close(); }
console.log('site', SITE, '- pages:', MAPS.map(m => m.id + '/').join(' '));
