/* ════════════════════════════════════════════════════════════════
   Records the AI Assistant demo on the homepage (#agents):
   assets/home/assistant-demo.mp4, assistant-demo.webp (still of the finished
   conversation) and assistant-demo-poster.jpg (the same still, the video's poster).

   The app is the real one: /demo-app (js/demo-mode.js, the read-only
   sample workspace "Amber & Clay") in a full-size frame. The assistant
   panel is opened, the question is typed into it and sent. The answer is
   the one CAMO's own backend gave to that question (tools/landing-v2/
   assistant-demo.json: POST /api/ai/chat, real AI provider, sample
   business). Only that one request is answered from the recording;
   everything else is the demo workspace as /demo shows it.

   NEEDS: playwright, ffmpeg (FFMPEG), Python 3 + Pillow, Chromium (CHROME_PATH)
   RUN:   node tools/landing-v2/record-assistant.js
   ════════════════════════════════════════════════════════════════ */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'assets', 'home');
const DEMO = require('./assistant-demo.json');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const PORT = 8948, BASE = 'http://127.0.0.1:' + PORT;
const FPS = 30, W = 1100, H = 760, SCALE = 1.5;
const SHOT_ONLY = process.argv.includes('--shot');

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

async function main() {
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'camo-assistant-'));
  try {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE, reducedMotion: 'no-preference' });
    await ctx.clock.install({ time: new Date('2026-12-08T10:30:00') });
    await ctx.clock.resume();
    await ctx.route(/^(?!http:\/\/127\.0\.0\.1:8948)/, (r) => (/^https:\/\/(cdn\.jsdelivr\.net|unpkg\.com|esm\.sh|fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com)\//.test(r.request().url()) ? r.continue() : r.abort()));
    // the demo replaces orvAiSend with a "not available" message; keep the
    // app's own function so the real send flow (typing, bubbles) is recorded
    await ctx.addInitScript(() => {
      let cur;
      Object.defineProperty(window, 'orvAiSend', { configurable: true, get: () => cur, set: (fn) => { if (fn && !fn._demo && !window.__realAiSend) window.__realAiSend = fn; cur = fn; } });
    });
    const page = await ctx.newPage();
    await page.goto(BASE + '/__record', { waitUntil: 'load' });
    const app = await (async () => { for (let i = 0; i < 100; i++) { const f = page.frames().find((x) => /\/demo-app(\?|$)/.test(x.url())); if (f) return f; await page.waitForTimeout(100); } throw new Error('demo frame missing'); })();
    await app.waitForSelector('.onv-item[data-onv="dashboard"]', { state: 'visible', timeout: 30000 });
    await page.waitForTimeout(1500);
    // the one recorded answer: POST /api/ai/chat → the backend's response
    await app.evaluate((resp) => {
      const f = window.fetch;
      window.__chatGate = new Promise((r) => { window.__releaseChat = r; });
      window.fetch = function (u, init) {
        if (/\/api\/ai\/chat(\?|$)/.test(String(u && u.url || u))) return window.__chatGate.then(() => new Response(JSON.stringify(resp), { status: 200, headers: { 'Content-Type': 'application/json' } }));
        return f.apply(this, arguments);
      };
    }, DEMO.response);
    await app.evaluate(() => window.orvOpenAi());
    await page.mouse.move(2, H / 2);
    await page.waitForTimeout(1200);
    const box = await app.evaluate(() => { const r = document.getElementById('orvAiPanel').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; });
    const clip = { x: Math.max(0, Math.floor(box.x)), y: Math.max(0, Math.floor(box.y)), width: Math.floor(Math.min(box.width, W - box.x)), height: Math.floor(Math.min(box.height, H - box.y)) };
    process.stdout.write('panel ' + JSON.stringify(clip) + '\n');
    const dir = path.join(tmp, 'f'); fs.mkdirSync(dir);
    let n = 0;
    const snap = async (count) => { for (let i = 0; i < (count || 1); i++) { await page.screenshot({ path: path.join(dir, String(n).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 94, clip }); n++; } };
    if (!SHOT_ONLY) await snap(FPS);
    // type the question, a few characters per frame
    const q = DEMO.question;
    for (let i = 0; i < q.length; i += 3) {
      await app.evaluate((t) => { const el = document.getElementById('orvAiInput'); el.value = t; el.dispatchEvent(new Event('input', { bubbles: true })); }, q.slice(0, i + 3));
      if (!SHOT_ONLY) await snap(1);
    }
    if (!SHOT_ONLY) await snap(Math.round(FPS * 0.6));
    await app.evaluate(() => window.__realAiSend());
    if (!SHOT_ONLY) { for (let i = 0; i < FPS * 2; i++) { await snap(1); } } else await page.waitForTimeout(800);
    await app.evaluate(() => window.__releaseChat());
    await page.waitForTimeout(900);
    // scroll the conversation from the question down through the answer
    const maxScroll = await app.evaluate(() => { const fd = document.querySelector('#orvAiPanel .orv-ai-feed, #orvAiFeed, #orvAiPanel [class*="feed"]'); if (!fd) return -1; window.__feed = fd; const qEl = [...fd.querySelectorAll('.orv-ai-msg-user')].pop(); fd.scrollTop = qEl ? Math.max(0, fd.scrollTop + qEl.getBoundingClientRect().top - fd.getBoundingClientRect().top - 16) : 0; window.__startTop = fd.scrollTop; return fd.scrollHeight - fd.clientHeight; });
    process.stdout.write('feed scroll ' + maxScroll + '\n');
    if (!SHOT_ONLY) {
      await snap(Math.round(FPS * 2.2));
      const start = await app.evaluate(() => window.__startTop || 0);
      const steps = FPS * 7;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        await app.evaluate((y) => { if (window.__feed) window.__feed.scrollTop = y; }, Math.round(start + (maxScroll - start) * e));
        await snap(1);
      }
      await snap(FPS * 2);
    }
    await app.evaluate(() => { if (window.__feed) window.__feed.scrollTop = window.__startTop || 0; });
    const still = path.join(tmp, 'still.png');
    await page.screenshot({ path: still, type: 'png', clip });
    await ctx.close();
    fs.mkdirSync(OUT, { recursive: true });
    execFileSync('python', ['-c', 'import sys;from PIL import Image;im=Image.open(sys.argv[1]).convert("RGB");im.save(sys.argv[2],"WEBP",quality=86,method=6)', still, path.join(OUT, 'assistant-demo.webp')]);
    if (!SHOT_ONLY) {
      const mp4 = path.join(OUT, 'assistant-demo.mp4'), jpg = path.join(OUT, 'assistant-demo-poster.jpg');
      execFileSync(FFMPEG, ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(dir, '%05d.jpg'), '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '24', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p', '-movflags', '+faststart', '-an', mp4]);
      execFileSync('python', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=84,optimize=True,progressive=True)', still, jpg]);
      console.log('assistant-demo.mp4 ' + (n / FPS).toFixed(1) + ' s, ' + Math.round(fs.statSync(mp4).size / 1024) + ' KB');
    }
    console.log('still → assets/home/assistant-demo.webp');
  } finally {
    await browser.close(); server.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
