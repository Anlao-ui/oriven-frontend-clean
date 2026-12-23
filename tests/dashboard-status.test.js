// ════════════════════════════════════════════════════════════════
// Dashboard / Needs Attention: a platform whose status check fails (server
// busy or restarting) is asked again, shown as "Couldn't check" (never "Not
// connected"), its numbers are still read, and the failure isn't remembered.
// Demo workspace (/demo-app), local static server only, fenced.
// RUN: node tests/dashboard-status.test.js
// ════════════════════════════════════════════════════════════════
const { chromium } = require('playwright'); const { fenceBrowser } = require('./_fence');
const path = require('path');
const fs = require('fs');
const http = require('http');
const ROOT = path.resolve(__dirname, '..');
const PORT = 8991, BASE = 'http://127.0.0.1:' + PORT;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.ico': 'image/x-icon' };
const rules = fs.readFileSync(path.join(ROOT, '_redirects'), 'utf8').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/));
const slash = (x) => (x.length > 1 ? x.replace(/\/+$/, '') : x);
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, BASE).pathname);
  const m = rules.find((x) => slash(x[0]) === slash(p) && /^200/.test(x[2] || '')); if (m) p = m[1].split('?')[0];
  let f = path.join(ROOT, p);
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); } catch (_) { if (fs.existsSync(f + '.html')) f += '.html'; }
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});

let pass = 0, fail = 0; const check = (n, ok, info) => { ok ? pass++ : fail++; console.log((ok ? 'PASS — ' : 'FAIL — ') + n + (ok ? '' : ' :: ' + JSON.stringify(info))); };
(async () => {
  await new Promise((ok) => srv.listen(PORT, '127.0.0.1', ok));
  const b = await chromium.launch({ executablePath: process.env.TEST_CHROME_PATH || undefined }); fenceBrowser(b, BASE);
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '/demo-app'); await p.waitForTimeout(5500);
  // Google's status check fails N times (server busy), everything else answers as usual.
  await p.evaluate(() => { const real = window.apiFetch; window.__fail = 0; window.__asked = 0; window.apiFetch = function (u, o) { if (/\/api\/google\/status/.test(u)) { window.__asked++; if (window.__fail > 0) { window.__fail--; return Promise.resolve({ ok: false, status: 502, data: null }); } } return real.apply(this, arguments); }; });
  const run = async (n) => { await p.evaluate((k) => { window.__fail = k; window.__asked = 0; orvAnalytics.reset(); orvAppNav.go('dashboard'); orvDashboard.load(true); }, n); await p.waitForTimeout(4500);
    return p.evaluate(() => ({ google: ([...document.querySelectorAll('#dshRoot .dsh-plats li')].find(li => /^Google/.test(li.innerText)) || {}).innerText, asked: window.__asked, attn: (window.orvAttention.items() || []).map(x => x.title) })); };
  let r = await run(1);
  check('one failed check → asked again, Dashboard says Google Connected, no "couldn\'t be checked"', /Connected/.test(r.google) && r.asked >= 2 && !r.attn.some(t => /Google.*couldn/.test(t)), r);
  r = await run(99);
  check('check keeps failing → Dashboard says "Couldn\'t check", never "Not connected"', /Couldn.t check/.test(r.google) && !/Not connected/.test(r.google), r);
  const series = await p.evaluate(() => (orvDashboard._state().data || []).map(x => x.p));
  check('…and the Google numbers are still read (like Performance Overview)', series.includes('google'), series);
  r = await run(0);
  check('next visit asks again (a failed check is not remembered) → Connected', /Connected/.test(r.google) && r.asked >= 1, r);
  check('no page errors', !errs.length, errs);
  console.log(pass + ' passed, ' + fail + ' failed'); await b.close(); srv.close(); process.exit(fail ? 1 : 0); })();
