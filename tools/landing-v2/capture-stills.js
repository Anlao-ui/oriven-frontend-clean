/* ════════════════════════════════════════════════════════════════
   Stills of the real app for the homepage sections (assets/home/v2/):
   the app is /demo-app (js/demo-mode.js, read-only sample workspace
   "Amber & Clay") in a full-size frame, exactly as /demo shows it.
   Each shot opens a page from the sidebar and screenshots the content
   area (or a part of it, given by a selector). Raw PNGs go to the folder
   given as the first argument; tools/landing-v2/encode-stills.py makes
   the webp files the page uses.

   NEEDS: playwright, Chromium (CHROME_PATH)
   RUN:   node tools/landing-v2/capture-stills.js <out-dir> [name …]
   ════════════════════════════════════════════════════════════════ */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'tmp-stills'));
const ONLY = process.argv.slice(3);
const PORT = 8949, BASE = 'http://127.0.0.1:' + PORT;
const W = 1440, H = 900, SCALE = 2;

// name → { nav: sidebar id | foot: footer id, sel?: element to capture, scroll?: px }
const SHOTS = {
  dashboard: { nav: 'dashboard' },
  plan: { nav: 'plan' },
  attention: { nav: 'attention' },
  platforms: { foot: 'platforms' },
  research: { nav: 'research' },
  competitive: { nav: 'competitive' },
  insights: { nav: 'insights' },
  campaigns: { nav: 'adstudio' },
  simulator: { nav: 'simulator' },
  create: { nav: 'create' },
  content: { nav: 'content' },
  testing: { nav: 'testing' },
  performance: { nav: 'overview' },
  compare: { nav: 'compare' },
  adsvsads: { nav: 'adsvsads' },
  'auto-overview': { nav: 'auto-overview' },
  'auto-rules': { nav: 'auto-rules' },
  'auto-activity': { nav: 'auto-activity' },
};

const rules = fs.readFileSync(path.join(ROOT, '_redirects'), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.json': 'application/json', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const FRAME_PAGE = '<!doctype html><html><head><meta charset="utf-8"><title>shot</title></head><body style="margin:0;overflow:hidden;background:#FCFBFE"><iframe src="/demo-app" title="demo" style="border:0;width:100vw;height:100vh;display:block"></iframe></body></html>';
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(q.url.split('?')[0]);
  if (p === '/__shot') { s.writeHead(200, { 'content-type': TYPES['.html'] }); return s.end(FRAME_PAGE); }
  const r = rules.find((x) => x[0] === p && /^200/.test(x[2])); if (r) p = r[1];
  let f = path.join(ROOT, p);
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); } catch (_) { if (fs.existsSync(f + '.html')) f += '.html'; }
  fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); s.end(e ? 'not found' : b); });
});

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  try {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE, reducedMotion: 'reduce' });
    await ctx.clock.install({ time: new Date('2026-12-08T10:30:00') });
    await ctx.clock.resume();
    await ctx.route(/^(?!http:\/\/127\.0\.0\.1:8949)/, (r) => (/^https:\/\/(cdn\.jsdelivr\.net|unpkg\.com|esm\.sh|fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com)\//.test(r.request().url()) ? r.continue() : r.abort()));
    const page = await ctx.newPage();
    await page.goto(BASE + '/__shot', { waitUntil: 'load' });
    let app = null;
    for (let i = 0; i < 100 && !app; i++) { app = page.frames().find((x) => /\/demo-app(\?|$)/.test(x.url())); if (!app) await page.waitForTimeout(100); }
    if (!app) throw new Error('demo frame missing');
    await app.waitForSelector('.onv-item[data-onv="dashboard"]', { state: 'visible', timeout: 30000 });
    await page.waitForTimeout(2000);
    for (const [name, s] of Object.entries(SHOTS)) {
      if (ONLY.length && !ONLY.includes(name)) continue;
      if (s.nav) await app.click('.onv-item[data-onv="' + s.nav + '"]');
      else await app.click('[data-onv-foot="' + s.foot + '"]');
      await page.mouse.move(W - 2, H / 2);
      await page.waitForTimeout(2200);
      await app.evaluate((y) => { const sc = document.querySelector('.mc'); if (sc) sc.scrollTop = y || 0; }, s.scroll || 0);
      await page.waitForTimeout(300);
      const box = await app.evaluate(() => { const side = document.querySelector('.onv-item'); const sx = side ? Math.round(side.closest('nav,aside,div').getBoundingClientRect().right) : 0; const el = document.querySelector('.mc'); const r = el && el.getBoundingClientRect(); return r && r.width > 50 && r.height > 50 && r.top >= 0 ? { x: r.left, y: r.top, width: r.width, height: Math.min(r.height, innerHeight - r.top) } : { x: 264, y: 0, width: innerWidth - 264, height: innerHeight }; });
      await page.screenshot({ path: path.join(OUT, name + '.png'), type: 'png', clip: box });
      process.stdout.write(name + ' ' + JSON.stringify(box) + '\n');
    }
  } finally { await browser.close(); server.close(); }
}
main().catch((e) => { console.error(e); process.exit(1); });
