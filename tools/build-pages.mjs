// Run from tools/: node build-pages.mjs
// Writes everything a link preview needs, all from the site address SITE in ../index.html:
//   - the preview tags in the <head> of ../index.html (between the "preview tags" comments)
//   - ../<map id>/index.html for each map: that map's preview, then a jump to ../#<map id>
//   - the preview images ../og-image.jpg and ../og/<map id>.jpg (1200x630 JPEG, small enough for WhatsApp),
//   - the game's own pictures ../img/hero.webp and ../img/<map id>.webp (from cover-bg.jpg and art/),
//     drawn by og.html and saved with a headless Edge or Chrome (set BROWSER=path to use another one)
// Run again after changing SITE, a map's title or lead, or thumbs.json.
import fs from 'fs';
import path from 'path';
import http from 'http';
import { spawn } from 'child_process';

const ROOT = path.resolve('..');
const indexFile = path.join(ROOT, 'index.html');
let src = fs.readFileSync(indexFile, 'utf8');
const SITE = src.match(/const SITE = '([^']+)';/)[1];
// MAPS is a plain object literal in the game script
const MAPS = new Function('return ' + src.match(/const MAPS = (\[[\s\S]*?\r?\n\]);/)[1])();
const home = {};
for (const [, lang, name, lead] of src.matchAll(/(zh|ja|en):\{home:'([^']*)',homeLead:'([^']*)'/g)) home[lang] = { name, lead };

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tags = ({ title, desc, url, image }) => [
  `<meta name="description" content="${esc(desc)}">`,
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

// 2. one small page per map
for (const m of MAPS) {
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
