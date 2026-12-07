/* ════════════════════════════════════════════════════════════════
   The last rebrand finish (2026-12-06):

   A. Six modules (#how): the official logo, exactly as supplied (one
      image, no recoloured twin, no filter or mask), and its step accent
      follows the ONE active-step state (js/landing.js setStep) in the same
      frame as the steps, at every step, scrolling slowly, fast and back and
      forth; the accent runs as long as the steps' own fade (≤ .5 s).
   B. Product films (#inside): switching tabs, however fast and back and
      forth, never shows another film or an old frame. A film's video is
      only visible once it shows a frame from the start of the current
      activation; until then its own poster (its first frame) shows.
   C. The films themselves: six recordings of the current app; the logo at
      the top left of the sidebar in every film, at the start, middle and
      end, is the app's own logo (assets/camo/camo-symbol.png) as the real
      app draws it; lengths as tools/product-films.js says.
   D. No loading layer: /demo goes straight to the demo app (no "Loading
      the demo…"); the demo app never shows the sign-in form or the older
      Control Center before its Dashboard; after sign-in the routing wait
      has no spinner (a plain screen).
   Own static server + tests/_fence.js (nothing leaves the browser).
   RUN: node tests/rebrand-finish.test.js
   ════════════════════════════════════════════════════════════════ */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8909, BASE = 'http://127.0.0.1:' + PORT;
const CHROME_PATH = process.env.TEST_CHROME_PATH || process.env.CHROME_PATH || undefined;
const FILMS = require('../tools/product-films');
let pass = 0, fail = 0;
function check(name, cond, detail) { if (cond) { pass++; console.log('PASS — ' + name); } else { fail++; console.log('FAIL — ' + name + (detail !== undefined ? ' | ' + JSON.stringify(detail).slice(0, 1500) : '')); } }

const rules = fs.readFileSync(path.join(ROOT, '_redirects'), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.json': 'application/json', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const FRAME_PAGE = '<!doctype html><html><body style="margin:0;overflow:hidden"><iframe src="/demo-app" style="border:0;width:100vw;height:100vh;display:block"></iframe></body></html>';
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(q.url.split('?')[0]);
  if (p === '/__framed') { s.writeHead(200, { 'content-type': TYPES['.html'] }); return s.end(FRAME_PAGE); }
  const r = rules.find((x) => x[0] === p && /^200/.test(x[2])); if (r) p = r[1];
  let f = path.join(ROOT, p);
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); } catch (_) { if (fs.existsSync(f + '.html')) f += '.html'; }
  fs.readFile(f, (e, b) => {
    if (e) { s.writeHead(404); return s.end('not found'); }
    const type = TYPES[path.extname(f)] || 'application/octet-stream';
    const range = q.headers.range && /bytes=(\d*)-(\d*)/.exec(q.headers.range);
    if (range) { // videos seek with range requests
      const start = range[1] ? +range[1] : 0, end = range[2] ? +range[2] : b.length - 1;
      s.writeHead(206, { 'content-type': type, 'accept-ranges': 'bytes', 'content-range': `bytes ${start}-${end}/${b.length}`, 'content-length': end - start + 1 });
      return s.end(b.subarray(start, end + 1));
    }
    s.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': b.length }); s.end(b);
  });
});
const REJECT = { v: 1, ads: false, stats: false, at: '2026-12-04T00:00:00.000Z' };

async function main() {
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  const browser = await chromium.launch(Object.assign({ args: ['--autoplay-policy=no-user-gesture-required'] }, CHROME_PATH ? { executablePath: CHROME_PATH } : {}));
  require('./_fence').fenceBrowser(browser, BASE);
  async function open(p, o = {}) {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1440, height: 900 } }, o));
    const page = await ctx.newPage(); const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((c) => { try { localStorage.setItem('orv_consent_v1', JSON.stringify(c)); } catch (_) {} }, REJECT);
    await page.goto(BASE + p, { waitUntil: 'load' });
    await page.waitForTimeout(800);
    return { ctx, page, errors };
  }

  // ── A. Logo accent = the active step, in the same frame ──
  console.log('\nA. Six modules: logo follows the active step');
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const { ctx, page, errors } = await open('/', { viewport: { width: w, height: h }, isMobile: w < 800, hasTouch: w < 800 });
    // every frame: the active step and the logo's state, while scrolling
    await page.evaluate(() => {
      window.__mis = []; window.__frames = 0; window.__seen = new Set();
      const steps = [...document.querySelectorAll('#how .ik-step')], logo = document.querySelector('#how .chx-logo');
      const tick = () => {
        const i = steps.findIndex((s) => s.classList.contains('is-active'));
        const alt = logo.classList.contains('is-alt'), want = i > 0 && i % 2 === 1;
        window.__frames++; window.__seen.add(i);
        if (alt !== want) window.__mis.push({ i, alt });
        if (!window.__stop) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const sc = '#view-landing';
    const stepTop = async (k) => page.evaluate(([k, sc]) => { const s = document.querySelectorAll('#how .ik-step')[k], el = document.querySelector(sc); return el.scrollTop + s.getBoundingClientRect().top - innerHeight * 0.45; }, [k, sc]);
    const tops = []; for (let k = 0; k < 6; k++) tops.push(await stepTop(k));
    const go = (y) => page.evaluate(([y, sc]) => { document.querySelector(sc).scrollTop = y; }, [y, sc]);
    // slow: step by step, a pause on each
    for (const y of tops) { await go(y); await page.waitForTimeout(450); }
    // fast: jumps without waiting, forward, back, random
    for (const k of [0, 5, 1, 4, 2, 3, 0, 3, 5, 0, 2, 1, 5]) { await go(tops[k]); await page.waitForTimeout(16); }
    // back and forth around each boundary
    for (let k = 1; k < 6; k++) for (let r = 0; r < 4; r++) { await go(tops[k] - 30); await page.waitForTimeout(20); await go(tops[k] + 30); await page.waitForTimeout(20); }
    await page.waitForTimeout(200);
    const res = await page.evaluate(() => { window.__stop = true; return { mis: window.__mis, frames: window.__frames, seen: [...window.__seen].sort() }; });
    check(w + ' px: in every frame the logo matches the active step (01 rest, 02 accent, 03 rest …), slow, fast and back and forth', res.mis.length === 0 && res.frames > 60 && [0, 1, 2, 3, 4, 5].every((k) => res.seen.includes(k)), res);
    // the active step's own number and the accent agree on the step itself
    await go(tops[1]); await page.waitForTimeout(100);
    const st = await page.evaluate(() => ({ step: document.querySelector('[data-ik-loop]').getAttribute('data-step'), alt: document.querySelector('#how .chx-logo').classList.contains('is-alt') }));
    check(w + ' px: one state: the loop carries the active step (data-step="2") and the logo carries the accent with it', st.step === '2' && st.alt === true, st);
    const tr = await page.evaluate(() => { const l = getComputedStyle(document.querySelector('#how .chx-logo')); return { logo: l.transitionDuration, logoEase: l.transitionTimingFunction }; });
    const secs = (v) => Math.max(...String(v).split(',').map((x) => parseFloat(x) || 0));
    check(w + ' px: the accent runs with the step change (≤ .5 s), no spring overshoot', secs(tr.logo) <= 0.5 && !/1\.\d+\)/.test(tr.logoEase) && !/,\s*1\.\d/.test(tr.logoEase), tr);
    // the logo is the official file, untouched: one image, no filter, no mask, not stretched
    const lg = await page.evaluate(() => { const im = [...document.querySelectorAll('#how .chx-logo img')], c = im[0] && getComputedStyle(im[0]), r = im[0] && im[0].getBoundingClientRect();
      return { n: im.length, src: im[0] && im[0].getAttribute('src'), w: im[0] && im[0].naturalWidth, filter: c && c.filter, mask: c && (c.maskImage || c.webkitMaskImage), ratio: r && +(r.width / r.height).toFixed(3), nat: im[0] && +(im[0].naturalWidth / im[0].naturalHeight).toFixed(3) }; });
    check(w + ' px: the logo is the official file only (one image, no recoloured twin, no filter or mask, ratio kept)', lg.n === 1 && lg.src === '/assets/camo/camo-symbol-large.png' && lg.w > 0 && lg.filter === 'none' && lg.mask === 'none' && Math.abs(lg.ratio - lg.nat) < 0.02, lg);
    check(w + ' px: no page errors', errors.length === 0, errors);
    await ctx.close();
  }
  // reduced motion: the state still follows the step, nothing moves
  {
    const { ctx, page } = await open('/', { reducedMotion: 'reduce' });
    const r = await page.evaluate(async () => {
      const el = document.querySelector('#view-landing'), s = document.querySelectorAll('#how .ik-step')[1];
      el.scrollTop += s.getBoundingClientRect().top - innerHeight * 0.45;
      await new Promise((r) => setTimeout(r, 150));
      return { alt: document.querySelector('#how .chx-logo').classList.contains('is-alt'), scale: getComputedStyle(document.querySelector('#how .chx-logo')).scale };
    });
    check('reduced motion: the state still follows the step, the logo does not move', r.alt === true && r.scale === 'none', r);
    await ctx.close();
  }

  // ── B. Product films: never a wrong film or an old frame ──
  console.log('\nB. Product films: tab switching');
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const { ctx, page, errors } = await open('/', { viewport: { width: w, height: h }, isMobile: w < 800, hasTouch: w < 800 });
    await page.evaluate(() => { const s = document.querySelector('[data-ik-inside]'); document.querySelector('#view-landing').scrollTop += s.getBoundingClientRect().top - 80; });
    await page.waitForTimeout(1500);
    // every frame: which videos can be seen, whose shot they are, and their time
    await page.evaluate(async () => {
      window.__bad = []; window.__shown = []; window.__frames = 0; window.__checked = 0;
      const shots = [...document.querySelectorAll('[data-ik-inside] .ik-shot')];
      // what is really drawn: a fingerprint of an image or of the video's current
      // frame, the mean colour of 16 × 9 blocks (insensitive to scaling detail)
      const W = 320, H = 180, B = 20, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
      g.imageSmoothingQuality = 'high';
      const print = (src) => {
        g.clearRect(0, 0, W, H); g.drawImage(src, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, out = [];
        for (let by = 0; by < H / B; by++) for (let bx = 0; bx < W / B; bx++) { let r = 0, gg = 0, bb = 0; for (let y = by * B; y < by * B + B; y++) for (let x = bx * B; x < bx * B + B; x++) { const k = (y * W + x) * 4; r += d[k]; gg += d[k + 1]; bb += d[k + 2]; } out.push(r / (B * B), gg / (B * B), bb / (B * B)); }
        return out;
      };
      const diff = (a, b) => { let m = 0; for (let k = 0; k < a.length; k++) m = Math.max(m, Math.abs(a[k] - b[k])); return m; }; // the largest block difference
      const posters = await Promise.all(shots.map((s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(print(i)); i.onerror = () => ok(null); i.src = s.querySelector('video').getAttribute('poster'); })));
      const tick = () => {
        window.__frames++;
        const active = shots.findIndex((s) => s.classList.contains('is-active'));
        shots.forEach((s, j) => {
          const v = s.querySelector('video.ik-film'); if (!v) return;
          const seen = getComputedStyle(s).display !== 'none' && getComputedStyle(v).opacity !== '0' && v.getBoundingClientRect().width > 0;
          if (!seen) return;
          if (j !== active) window.__bad.push({ kind: 'other film visible', j, active });
          // visible without a current frame of its own (still seeking/loading): the browser then shows whatever it drew last
          if (v.readyState < 2 && v.played.length) window.__bad.push({ kind: 'visible before its own frame', j, act: v.__act || 0, rs: v.readyState });
          const key = j + ':' + (v.__act || 0);
          if (!window.__shown.includes(key)) {
            // the first frame this film is seen in after it became active: the
            // picture actually drawn must be the film's start (its poster), never
            // where it was left or another film. (A video without data yet shows
            // its poster attribute: nothing to compare.)
            window.__shown.push(key);
            window.__log = window.__log || []; window.__log.push({ j, act: v.__act || 0, rs: v.readyState, t: +v.currentTime.toFixed(2) });
            if (v.readyState >= 2 && posters[j]) { window.__checked++; const d = diff(print(v), posters[j]); window.__log[window.__log.length - 1].d = Math.round(d); if ((v.__act || 0) > 0 && d > 12) window.__bad.push({ kind: 'old frame visible', j, act: v.__act || 0, diff: Math.round(d), t: v.currentTime }); }
          }
        });
        if (!window.__stop) requestAnimationFrame(tick);
      };
      // count activations per film so each appearance is checked once
      shots.forEach((s) => new MutationObserver(() => { const v = s.querySelector('video.ik-film'); if (v && s.classList.contains('is-active')) { v.__act = (v.__act || 0) + 1; v.__wasReady = false; } }).observe(s, { attributes: true, attributeFilter: ['class'] }));
      requestAnimationFrame(tick);
    });
    const tabs = await page.$$('[data-ik-inside] .ik-tab');
    // let the first film play a while, so a stale frame would exist
    await page.waitForTimeout(2500);
    for (const k of [3, 0, 5, 1, 4, 2, 0, 2, 3, 3, 1, 0, 5, 4]) { await tabs[k].click(); await page.waitForTimeout(30); }
    for (let r = 0; r < 6; r++) { await tabs[1].click(); await page.waitForTimeout(60); await tabs[2].click(); await page.waitForTimeout(60); }
    // settle on a film, let it play, leave it mid-way, come back to it
    await tabs[4].click(); await page.waitForTimeout(3500);
    await tabs[0].click(); await page.waitForTimeout(1200);
    await tabs[4].click(); await page.waitForTimeout(1500);
    const res = await page.evaluate(() => { window.__stop = true; const shots = [...document.querySelectorAll('[data-ik-inside] .ik-shot')]; const a = shots.findIndex((s) => s.classList.contains('is-active')); const v = shots[a].querySelector('video.ik-film'); return { bad: window.__bad.slice(0, 8), frames: window.__frames, checked: window.__checked, log: window.__log, active: a, ready: v.classList.contains('is-ready'), playing: !v.paused, t: v.currentTime, src: (v.currentSrc || '').split('/').pop() }; });
    check(w + ' px: during fast and back-and-forth switching no other film and no old frame is ever visible', res.bad.length === 0 && res.frames > 60 && res.checked >= 3, res);
    check(w + ' px: the film of the active tab plays and is shown (research.mp4), from its start', res.active === 4 && res.ready && res.playing && res.src === 'research.mp4' && res.t < 3, res);
    const bg = await page.evaluate(() => [...document.querySelectorAll('[data-ik-inside] .ik-shot')].map((s) => ({ bg: s.querySelector('.ik-shot__media').style.backgroundImage, poster: s.querySelector('video').getAttribute('poster') })));
    check(w + ' px: underneath each video its own poster (first frame), never another film\'s', bg.length === 6 && bg.every((b) => b.bg.includes(b.poster)), bg);
    check(w + ' px: no page errors', errors.length === 0, errors);
    await ctx.close();
  }
  {
    // paused (reduced motion): only posters, the video never shows a frame of its own
    const { ctx, page } = await open('/', { reducedMotion: 'reduce' });
    await page.evaluate(() => { const s = document.querySelector('[data-ik-inside]'); document.querySelector('#view-landing').scrollTop += s.getBoundingClientRect().top - 80; });
    await page.waitForTimeout(800);
    const tabs = await page.$$('[data-ik-inside] .ik-tab');
    await tabs[2].click(); await page.waitForTimeout(300);
    const r = await page.evaluate(() => { const s = document.querySelector('[data-ik-inside] .ik-shot.is-active'), v = s.querySelector('video'); return { paused: v.paused, op: getComputedStyle(v).opacity, bg: s.querySelector('.ik-shot__media').style.backgroundImage }; });
    check('reduced motion: nothing plays by itself; the active tab shows its own poster', r.paused && r.op === '0' && /creative-studio\.jpg/.test(r.bg), r);
    await ctx.close();
  }

  // ── C. The films: the app's own logo, top left, all the way through ──
  console.log('\nC. Films show the current CAMO logo');
  {
    // the app's sidebar logo as the real app draws it (1280 × 720, as recorded)
    const { ctx, page } = await open('/__framed', { viewport: { width: 1280, height: 720 } });
    let app = null;
    for (let i = 0; i < 100 && !app; i++) { app = page.frames().find((f) => /\/demo-app(\?|$)/.test(f.url())); if (!app) await page.waitForTimeout(100); }
    await app.waitForSelector('.orv-sb-logo-img', { state: 'visible', timeout: 20000 });
    await page.waitForTimeout(1200);
    const logo = await app.evaluate(() => { const i = document.querySelector('.orv-sb-logo-img'), r = i.getBoundingClientRect(); return { src: i.getAttribute('src'), x: r.left, y: r.top, w: r.width, h: r.height }; });
    check('the app\'s sidebar logo is the official CAMO symbol (assets/camo/camo-symbol.png)', /assets\/camo\/camo-symbol\.png$/.test(logo.src) && logo.w > 30, logo);
    const clip = { x: Math.floor(logo.x) - 4, y: Math.floor(logo.y) - 4, width: Math.ceil(logo.w) + 8, height: Math.ceil(logo.h) + 8 };
    const ref = 'data:image/png;base64,' + (await page.screenshot({ clip })).toString('base64');
    await ctx.close();
    const { ctx: c2, page: p2 } = await open('/robots.txt', { viewport: { width: 1280, height: 720 } });
    for (const f of FILMS) {
      const r = await p2.evaluate(async ([key, ref, clip]) => {
        const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
        const refImg = await img(ref);
        const cmp = (drawable, sw, sh) => { // the logo area of a 1280 × 720 frame against the app's logo
          const c = document.createElement('canvas'); c.width = clip.width; c.height = clip.height; const g = c.getContext('2d');
          g.drawImage(drawable, clip.x * sw / 1280, clip.y * sh / 720, clip.width * sw / 1280, clip.height * sh / 720, 0, 0, clip.width, clip.height);
          const a = g.getImageData(0, 0, clip.width, clip.height).data;
          g.clearRect(0, 0, c.width, c.height); g.drawImage(refImg, 0, 0, clip.width, clip.height);
          const b = g.getImageData(0, 0, clip.width, clip.height).data;
          let d = 0; for (let k = 0; k < a.length; k += 4) d += Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]);
          return Math.round(d / (a.length / 4) / 3 * 10) / 10; // mean difference per channel, 0–255
        };
        const poster = await img('/assets/films/product/' + key + '.jpg');
        const out = { poster: cmp(poster, poster.naturalWidth, poster.naturalHeight), frames: [] };
        const v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.src = '/assets/films/product/' + key + '.mp4';
        await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('video ' + key)); });
        out.duration = v.duration; out.w = v.videoWidth; out.h = v.videoHeight;
        for (const t of [0.1, v.duration / 2, v.duration - 0.2]) {
          await new Promise((ok) => { v.onseeked = ok; v.currentTime = t; });
          out.frames.push(cmp(v, v.videoWidth, v.videoHeight));
        }
        return out;
      }, [f.key, ref, clip]);
      check(f.n + ' ' + f.name + ': 1920 × 1080, ' + f.seconds + ' s; the logo top left matches the app\'s own logo in the poster and at start, middle and end (mean difference < 12/255)',
        r.w === 1920 && r.h === 1080 && Math.abs(r.duration - f.seconds) < 0.1 && r.poster < 12 && r.frames.length === 3 && r.frames.every((d) => d < 12), r);
    }
    await c2.close();
  }

  // ── D. No loading layer between the click and the tool ──
  console.log('\nD. Straight into the tool');
  {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8') + fs.readFileSync(path.join(ROOT, 'demo.html'), 'utf8');
    check('/demo: no "Loading the demo…" layer in the page (index.html, demo.html)', !/ov-demo-hero__loading|Loading the demo/.test(html));
    const css = fs.readFileSync(path.join(ROOT, 'css/onboarding-flow.css'), 'utf8');
    check('after sign-in, while the server routes the account: no spinner, no animation (a plain screen)', !/orv-routing[^{]*::after/.test(css) && !/orv-routing-spin/.test(css) && /html\.orv-routing #authOverlay > :not\(:first-child\) \{ visibility: hidden; \}/.test(css));
    for (const p of ['/demo', '/__framed']) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
      await ctx.addInitScript(() => {
        if (!/\/demo-app$/.test(location.pathname)) return;
        window.__seen = { overlay: 0, oldHome: 0, dash: 0, frames: 0 };
        const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
        const t0 = performance.now();
        const tick = () => {
          const S = window.__seen; S.frames++;
          if (vis(document.getElementById('authOverlay'))) S.overlay++;
          if (vis(document.getElementById('owHome'))) S.oldHome++;
          if (vis(document.getElementById('dshRoot'))) S.dash++;
          if (performance.now() - t0 < 4000) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      const page = await ctx.newPage(); const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.addInitScript((c) => { try { localStorage.setItem('orv_consent_v1', JSON.stringify(c)); } catch (_) {} }, REJECT);
      await page.goto(BASE + p, { waitUntil: 'load' });
      await page.waitForTimeout(4500);
      const fr = page.frames().find((f) => /\/demo-app(\?|$)/.test(f.url()));
      if (!fr) { check(p + ': the demo frame loads', false); await ctx.close(); continue; }
      const s = await fr.evaluate(() => window.__seen);
      check(p + ': the demo app never shows the sign-in form or the older Control Center; its Dashboard appears', s.overlay === 0 && s.oldHome === 0 && s.dash > 10 && s.frames > 60, s);
      check(p + ': no page errors', errors.length === 0, errors);
      await ctx.close();
    }
  }

  await browser.close(); server.close();
  console.log(`\n${pass + fail} checks run, ${pass} passed, ${fail} failed.`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
