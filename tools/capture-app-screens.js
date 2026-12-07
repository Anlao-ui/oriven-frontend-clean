/* ════════════════════════════════════════════════════════════════
   Screenshots of the real app for the /learn articles:
   assets/films/posters/film-<name>.webp (1600 × 900) and
   film-<name>-800.webp (800 × 450). The file names are historic (they were
   once the posters of older films); the pages refer to them as they are.

   What is captured is the real app: /demo-app (js/demo-mode.js, the
   read-only sample workspace) in a full-size frame, as the /demo page shows
   it. The sidebar, its logo (assets/camo/camo-symbol.png) and every page are
   the app's own. Run it after a visible change to the app or the logo.

   NEEDS: playwright (node_modules), Chromium (CHROME_PATH, or Playwright's
          own), Python 3 with Pillow (webp encoding).
   RUN:   node tools/capture-app-screens.js
   ════════════════════════════════════════════════════════════════ */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'assets', 'films', 'posters');
const PORT = 8947, BASE = 'http://127.0.0.1:' + PORT;

// poster name → sidebar id (js/appNav.js SECTIONS)
const SHOTS = { create: 'create', campaigns: 'overview', 'research-v2': 'research', autopilot: 'auto-rules', launch: 'adstudio', 'control-center-v2': 'dashboard' };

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
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'camo-shots-'));
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.25, reducedMotion: 'reduce' });
    await ctx.clock.install({ time: new Date('2026-12-06T14:30:00') });
    await ctx.clock.resume();
    await ctx.route(/^(?!http:\/\/127\.0\.0\.1:8947)/, (r) => (/^https:\/\/(cdn\.jsdelivr\.net|unpkg\.com|esm\.sh|fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com)\//.test(r.request().url()) ? r.continue() : r.abort()));
    const page = await ctx.newPage();
    await page.goto(BASE + '/__shot', { waitUntil: 'load' });
    let app = null;
    for (let i = 0; i < 100 && !app; i++) { app = page.frames().find((x) => /\/demo-app(\?|$)/.test(x.url())); if (!app) await page.waitForTimeout(100); }
    if (!app) throw new Error('demo frame missing');
    await app.waitForSelector('.onv-item[data-onv="dashboard"]', { state: 'visible', timeout: 30000 });
    await page.waitForTimeout(1500);
    for (const [name, id] of Object.entries(SHOTS)) {
      await app.click('.onv-item[data-onv="' + id + '"]');
      await page.mouse.move(1278, 360);
      await page.waitForTimeout(1600);
      await app.evaluate(() => { const sc = document.querySelector('.mc'); if (sc) sc.scrollTop = 0; });
      const png = path.join(tmp, name + '.png');
      await page.screenshot({ path: png, type: 'png' });
      execFileSync(process.env.PYTHON || 'python', ['-c', [
        'import sys', 'from PIL import Image',
        'im = Image.open(sys.argv[1]).convert("RGB")',
        'im.resize((1600, 900), Image.LANCZOS).save(sys.argv[2], "WEBP", quality=86, method=6)',
        'im.resize((800, 450), Image.LANCZOS).save(sys.argv[3], "WEBP", quality=84, method=6)',
      ].join('\n'), png, path.join(OUT, 'film-' + name + '.webp'), path.join(OUT, 'film-' + name + '-800.webp')]);
      console.log('film-' + name + '.webp + -800.webp  ← ' + id);
    }
    await ctx.close();
  } finally {
    await browser.close(); server.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
