// ════════════════════════════════════════════════════════════════
// Snapchat Ads on the public website: the homepage "Works with the ad
// platforms you already use" network (five platforms around the centred
// logo, symmetric, no overflow at desktop / tablet / mobile), the five-row
// list, /product/snapchat-ads (generated page, routing, sitemap, footer),
// and consistent platform wording. Fenced: only this test's static server.
// RUN: node tests/snapchat-public.test.js
// ════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs');
const http = require('http');
const { chromium } = require('playwright');
const { fenceBrowser } = require('./_fence');

const ROOT = path.resolve(__dirname, '..');
const PORT = 8964, BASE = 'http://127.0.0.1:' + PORT;
let pass = 0, fail = 0;
const check = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? 'PASS — ' : 'FAIL — ') + name + (ok || info === undefined ? '' : ' :: ' + JSON.stringify(info).slice(0, 400))); };
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' };
const redirects = fs.readFileSync(path.join(ROOT, '_redirects'), 'utf8');
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, BASE).pathname);
  // the Netlify rewrites (200!) decide which file a path serves
  const m = redirects.split(/\r?\n/).map((l) => l.trim().split(/\s+/)).find((x) => x[0] === p && x[2] === '200!');
  if (m) p = m[1];
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});

(async () => {
  await new Promise((ok) => srv.listen(PORT, ok));
  const browser = await chromium.launch();
  fenceBrowser(browser, BASE);
  const errors = [];
  for (const [w, h] of [[1440, 900], [820, 1100], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(BASE + '/');
    await page.locator('#integrations').scrollIntoViewIfNeeded();
    // Homepage v2 (2026-12-09): the CAMO network is back beside the list of platforms with their official logos.
    const d = await page.evaluate(() => ({
      rows: Array.from(document.querySelectorAll('#integrations .ik-int')).map((e) => e.dataset.int),
      logos: Array.from(document.querySelectorAll('#integrations .ik-int .lv-int__logo use')).map((u) => u.getAttribute('href')),
      drawn: Array.from(document.querySelectorAll('#integrations .ik-int .lv-int__logo')).filter((x) => x.getBoundingClientRect().width >= 16).length,
      oldNet: !!document.querySelector('#integrations .ik-net'),
      netNodes: ['google', 'meta', 'tiktok', 'pinterest', 'snapchat', 'chatgpt'].filter((k) => document.querySelector('#integrations .ik-net .lv-net__node--' + k + ' use[href="#lv-g-' + k + '"]')),
      snapHref: (document.querySelector('#integrations .ik-int[data-int="snapchat"] .ik-int__more') || {}).getAttribute && document.querySelector('#integrations .ik-int[data-int="snapchat"] .ik-int__more').getAttribute('href'), overflow: document.documentElement.scrollWidth - innerWidth }));
    const ids = ['google', 'meta', 'tiktok', 'pinterest', 'snapchat', 'chatgpt'];
    check(w + ' · six platform rows in order, each with its logo, beside the CAMO network (CAMO centre, six platforms)', d.rows.join() === ids.join() && d.logos.join() === ids.map((k) => '#lv-g-' + k).join() && d.drawn === 6 && d.oldNet && d.netNodes.join() === ids.join(), d);
    check(w + ' · Snapchat row links to its product page; nothing scrolls sideways', d.snapHref === '/product/snapchat-ads' && d.overflow <= 0, d);
    await page.close();
  }
  // Product page
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const resp = await page.goto(BASE + '/product/snapchat-ads');
  const p = await page.evaluate(() => ({ title: document.title, ogTitle: (document.querySelector('meta[property="og:title"]') || {}).content, canonical: (document.querySelector('link[rel="canonical"]') || {}).href, h1: (document.querySelector('#view-product-snapchat-ads .ov-sp-h1') || {}).textContent, depth: (document.querySelector('#deep-product-snapchat-ads-h') || {}).textContent, foot: !!document.querySelector('.site-foot a[href="/product/snapchat-ads"]'), login: /Login Kit|Public Profile API/.test(document.body.innerText), traffic: /Traffic and Awareness campaigns only/.test(document.body.innerText) }));
  check('/product/snapchat-ads is served (Netlify rewrite) with its descriptive title, its own share title (og:title) and canonical', resp.status() === 200 && /Snapchat Ad Generator/.test(p.title) && /Snapchat Ad Generator/.test(p.ogTitle) && /\/product\/snapchat-ads$/.test(p.canonical || ''), p);
  check('product page: hero, generated "In detail" section, footer link', /Snapchat ads,\s*fully connected/.test(p.h1 || '') && /What CAMO builds on Snapchat/.test(p.depth || '') && p.foot, p);
  check('product page states the real limits (Traffic/Awareness only) and never calls it Login Kit / Public Profile API', p.traffic && !p.login, p);
  await page.close();
  await browser.close(); srv.close();
  // Files
  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  check('sitemap lists /product/snapchat-ads', /\/product\/snapchat-ads</.test(sitemap));
  const home = fs.readFileSync(path.join(ROOT, 'home.html'), 'utf8'), product = fs.readFileSync(path.join(ROOT, 'product.html'), 'utf8');
  check('"Five platforms." on /product, no "Four platforms." left', /Five platforms\./.test(product) && !/Four platforms\./.test(product + home));
  check('homepage FAQ names all six platforms', /TikTok Ads, Pinterest Ads, Snapchat Ads and ChatGPT Ads/.test(home));
  check('no Snapchat targeting suggestions are claimed anywhere (Audience Builder suggests for Meta, Google, TikTok and Pinterest only)', !/Targeting suggestions for[^.<]*Snapchat/.test(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')));
  check('no page errors', !errors.length, errors);
  console.log(`\n${pass + fail} checks run, ${pass} passed, ${fail} failed.`);
  process.exitCode = fail ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });
