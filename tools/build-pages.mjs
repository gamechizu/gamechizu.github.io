// Run from tools/: node build-pages.mjs
// Writes everything a link preview needs, all from the site address SITE in ../index.html:
//   - the preview tags in the <head> of ../index.html (between the "preview tags" comments)
//   - ../<map id>/index.html for each map: that map's preview, then a jump to ../#<map id>
//   - the preview images ../og-image.png and ../og/<map id>.png (1200x630), drawn by og.html
//     and saved with a headless Edge or Chrome (set BROWSER=path to use another one)
// Run again after changing SITE, a map's title or lead, or thumbs.json.
import fs from 'fs';
import path from 'path';
import http from 'http';
import { execFile } from 'child_process';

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
  ...tags({ title: `${home.zh.name} / ${home.en.name}`, desc: homeDesc, url: SITE, image: SITE + 'og-image.png' }),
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
    ...tags({ title: `${t.zh} / ${t.en} | Chizu`, desc: `${m.lead.zh} ${m.lead.en}`, url: SITE + m.id + '/', image: SITE + 'og/' + m.id + '.png' }),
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
const TYPES = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port, host = new URL(SITE).host + new URL(SITE).pathname.replace(/\/$/, '');
fs.mkdirSync(path.join(ROOT, 'og'), { recursive: true });
const shots = [[path.join(ROOT, 'og-image.png'), { ids: MAPS.map(m => m.id).join(','), t1: home.zh.name.replace(/^Chizu\s*/, ''), t2: home.ja.name.replace(/^Chizu\s*/, ''), t3: home.en.name.replace(/^Chizu\s*(.)/, (_, c) => c.toUpperCase()) }],
  ...MAPS.map(m => [path.join(ROOT, 'og', m.id + '.png'), { ids: m.id, t1: m.title.zh, t2: m.title.ja, t3: m.title.en }])];
try {
  for (const [file, q] of shots) {
    const url = `http://127.0.0.1:${port}/tools/og.html?` + new URLSearchParams({ ...q, host });
    // run the browser asynchronously so that this script's own server can answer it;
    // a fresh profile per shot, so that a browser still closing from the last shot is not reused
    const t0 = Date.now(), profile = path.join(path.resolve('preview'), 'browser-profile', path.basename(file, '.png'));
    await new Promise(ok => execFile(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
      '--window-size=1200,630', '--virtual-time-budget=5000', `--user-data-dir=${profile}`, `--screenshot=${file}`, url], { timeout: 60000 }, () => ok()));
    // the browser may exit before the file is written: wait for a file newer than this shot
    for (let i = 0; i < 60 && !(fs.existsSync(file) && fs.statSync(file).mtimeMs >= t0 - 1000); i++) await new Promise(r => setTimeout(r, 250));
    if (!(fs.existsSync(file) && fs.statSync(file).mtimeMs >= t0 - 1000)) throw new Error('no screenshot: ' + file);
    console.log(path.relative(ROOT, file), fs.statSync(file).size, 'bytes');
  }
} finally { server.close(); }
console.log('site', SITE, '- pages:', MAPS.map(m => m.id + '/').join(' '));
