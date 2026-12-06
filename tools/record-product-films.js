/* ════════════════════════════════════════════════════════════════
   Records the six product films on the homepage ("The real product, not a
   mock-up.", #inside) and the section pages' "Watch the overview":
   assets/films/product/<key>.mp4 + <key>.jpg (poster = the first frame).

   What is recorded is the real app: /demo-app (js/demo-mode.js, the
   read-only sample workspace) inside a full-size frame, exactly as the
   /demo page shows it (framed, so without the demo banner). The sidebar,
   its logo (assets/camo/camo-symbol.png) and every page are the app's own;
   nothing is drawn over the recording.

   Each film visits its section's pages in sidebar order (tools/
   product-films.js), clicks the page in the sidebar, waits until it has
   rendered, then scrolls the page gently down. Every frame is a separate
   screenshot (1280 × 720 CSS px at 1.5× = 1920 × 1080), so the films are
   smooth at 30 fps however long a screenshot takes. ffmpeg encodes H.264
   (High, yuv420p, faststart), the length in tools/product-films.js exactly.

   The clock starts at an afternoon and runs normally ("Good afternoon")
   and every request outside this static server is refused, except the
   script/font CDNs the app loads (as on the live site).

   NEEDS: playwright (node_modules), ffmpeg with libx264 on PATH (or FFMPEG),
          Chromium (CHROME_PATH, or Playwright's own).
   RUN:   node tools/record-product-films.js [key …]   (default: all six)
   THEN:  node tests/product-films.test.js
   ════════════════════════════════════════════════════════════════ */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'assets', 'films', 'product');
const LIST = require('./product-films');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const PORT = 8946, BASE = 'http://127.0.0.1:' + PORT;
const FPS = 30, W = 1280, H = 720, SCALE = 1.5;

// sidebar ids (js/appNav.js SECTIONS) for the pages each film shows
const PAGES = {
  overview: ['dashboard', 'plan', 'attention'],
  campaigns: ['adstudio', 'simulator'],
  'creative-studio': ['create', 'content', 'testing'],
  analytics: ['overview', 'compare', 'adsvsads'],
  research: ['research', 'competitive', 'insights'],
  autopilot: ['auto-overview', 'auto-rules', 'auto-activity'],
};

const rules = fs.readFileSync(path.join(ROOT, '_redirects'), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.json': 'application/json', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const FRAME_PAGE = '<!doctype html><html><head><meta charset="utf-8"><title>rec</title></head><body style="margin:0;overflow:hidden;background:#FCFBFE"><iframe src="/demo-app" title="demo" style="border:0;width:100vw;height:100vh;display:block"></iframe></body></html>';
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(q.url.split('?')[0]);
  if (p === '/__record') { s.writeHead(200, { 'content-type': TYPES['.html'] }); return s.end(FRAME_PAGE); }
  const r = rules.find((x) => x[0] === p && /^200/.test(x[2])); if (r) p = r[1];
  let f = path.join(ROOT, p);
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); } catch (_) { if (fs.existsSync(f + '.html')) f += '.html'; }
  fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); s.end(e ? 'not found' : b); });
});

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // ease-in-out cubic

async function main() {
  const keys = process.argv.slice(2).filter((a) => !a.startsWith('-'));
  const films = LIST.filter((t) => !keys.length || keys.includes(t.key));
  if (!films.length) throw new Error('no film matches ' + keys.join(', '));
  execFileSync(FFMPEG, ['-version'], { stdio: 'ignore' });
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'camo-films-'));
  try {
    for (const film of films) {
      const ids = PAGES[film.key]; if (!ids) throw new Error('no pages for ' + film.key);
      const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE, reducedMotion: 'no-preference' });
      // the clock starts at an afternoon and then runs normally (a frozen clock
      // stops the app's own time-based work, e.g. the analytics figures)
      await ctx.clock.install({ time: new Date('2026-12-06T14:30:00') });
      await ctx.clock.resume();
      await ctx.route(/^(?!http:\/\/127\.0\.0\.1:8946)/, (r) => (/^https:\/\/(cdn\.jsdelivr\.net|unpkg\.com|esm\.sh|fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com)\//.test(r.request().url()) ? r.continue() : r.abort()));
      const page = await ctx.newPage();
      await page.goto(BASE + '/__record', { waitUntil: 'load' });
      const app = await (async () => { for (let i = 0; i < 100; i++) { const f = page.frames().find((x) => /\/demo-app(\?|$)/.test(x.url())); if (f) return f; await page.waitForTimeout(100); } throw new Error('demo frame missing'); })();
      await app.waitForSelector('.onv-item[data-onv="dashboard"]', { state: 'visible', timeout: 30000 });
      await page.waitForTimeout(1500);

      const dir = path.join(tmpRoot, film.key); fs.mkdirSync(dir);
      const total = film.seconds * FPS, perPage = Math.floor(total / ids.length);
      let n = 0;
      for (let p = 0; p < ids.length; p++) {
        const frames = p === ids.length - 1 ? total - n : perPage;
        await app.click('.onv-item[data-onv="' + ids[p] + '"]');
        await page.mouse.move(W - 2, H / 2); // no hover state left on the sidebar
        await page.waitForTimeout(1400); // the page renders and its own entrance settles
        const maxScroll = await app.evaluate(() => {
          const sc = document.querySelector('.mc'); if (!sc) return 0;
          sc.scrollTop = 0; return Math.max(0, sc.scrollHeight - sc.clientHeight);
        });
        const dist = Math.min(maxScroll, 640);
        const hold = Math.round(0.9 * FPS), move = Math.max(1, frames - 2 * hold);
        for (let f = 0; f < frames; f++) {
          const t = f < hold ? 0 : f >= hold + move ? 1 : ease((f - hold) / move);
          await app.evaluate((y) => { const sc = document.querySelector('.mc'); if (sc) sc.scrollTop = y; }, Math.round(dist * t));
          await page.screenshot({ path: path.join(dir, String(n).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 95 });
          n++;
        }
        process.stdout.write('  ' + film.key + ' · ' + ids[p] + ' · ' + frames + ' frames\n');
      }
      await ctx.close();
      const mp4 = path.join(OUT, film.key + '.mp4'), jpg = path.join(OUT, film.key + '.jpg');
      execFileSync(FFMPEG, ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(dir, '%05d.jpg'), '-frames:v', String(total), '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '25', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an', mp4]);
      execFileSync(FFMPEG, ['-v', 'error', '-y', '-i', mp4, '-frames:v', '1', '-vf', 'scale=1280:720', '-q:v', '3', jpg]);
      console.log(film.key + ': ' + film.seconds + ' s → ' + path.relative(ROOT, mp4) + ' (' + Math.round(fs.statSync(mp4).size / 1024) + ' KB) + poster');
    }
  } finally {
    await browser.close(); server.close();
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
