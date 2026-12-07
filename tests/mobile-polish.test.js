/* ════════════════════════════════════════════════════════════════
   Mobile polish (css/camo-polish.css, 2026-12) and the CAMO tab title.

   Phones 320 / 360 / 375 / 390 / 414 / 430 px, a tablet (768) and a
   desktop (1440):
   • no horizontal overflow on the main public pages;
   • homepage hero: fills the screen under the navbar (every width), copy
     vertically centred, and the main action is above the fold; the mobile flow (platforms → CAMO)
     shows its own wires, the desktop one keeps its own;
   • the six sections: on phones and tablets a slim sticky bar (≤ 90 px),
     never the old half-screen block; the logo's purple/green swap follows
     the steps (01 original, 02 swapped, 03 original);
   • problem visual: tidy two-column tools and one connected CAMO row;
   • the mobile menu starts under the header and its actions span the list;
   • every page's browser tab reads just "CAMO", while link previews
     (og:title) keep the page's own descriptive title.
   Own static server + tests/_fence.js (nothing leaves the browser).
   RUN: node tests/mobile-polish.test.js
   ════════════════════════════════════════════════════════════════ */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8899, BASE = 'http://127.0.0.1:' + PORT;
const CHROME_PATH = process.env.TEST_CHROME_PATH || 'C:/Users/Aleck/AppData/Local/ms-playwright/chromium-1228/chrome-win64/chrome.exe';
let pass = 0, fail = 0;
function check(name, cond, detail) { if (cond) { pass++; console.log('PASS — ' + name); } else { fail++; console.log('FAIL — ' + name + (detail !== undefined ? ' | ' + JSON.stringify(detail).slice(0, 500) : '')); } }

const rules = fs.readFileSync(path.join(ROOT, '_redirects'), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.webm': 'video/webm', '.json': 'application/json', '.vtt': 'text/vtt', '.ico': 'image/x-icon' };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(q.url.split('?')[0]);
  const r = rules.find((x) => x[0] === p && /^200/.test(x[2])); if (r) p = r[1];
  let f = path.join(ROOT, p);
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); } catch (_) { if (fs.existsSync(f + '.html')) f += '.html'; }
  fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); s.end(e ? 'not found' : b); });
});

const PHONES = [320, 360, 375, 390, 414, 430];
const PAGES = ['/', '/pricing', '/product', '/product/google-ads', '/create', '/about', '/faq', '/solutions', '/demo', '/learn/', '/learn/what-is-ppc-automation/', '/solutions/connected-workflow', '/blog', '/contact', '/login', '/signup'];
const REJECT = { v: 1, ads: false, stats: false, at: '2026-12-04T00:00:00.000Z' };

async function main() {
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  const browser = await chromium.launch({ executablePath: CHROME_PATH });
  require('./_fence').fenceBrowser(browser, BASE);
  async function open(width, p, height = 800) {
    const ctx = await browser.newContext({ viewport: { width, height }, isMobile: width < 800, hasTouch: width < 800 });
    const page = await ctx.newPage();
    await page.addInitScript((c) => { try { localStorage.setItem('orv_consent_v1', JSON.stringify(c)); } catch (_) {} }, REJECT);
    await page.goto(BASE + p, { waitUntil: 'load' });
    await page.waitForTimeout(700);
    return { ctx, page };
  }
  // the page's own scroller (the public views scroll inside #view-*)
  const scroller = `(() => [...document.querySelectorAll('[id^="view-"]')].find((e) => e.offsetParent !== null && e.scrollHeight > e.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(e).overflowY)) || document.scrollingElement)()`;

  // ── A. No horizontal overflow anywhere (top to bottom) ──
  console.log('\nA. No horizontal overflow');
  for (const width of [320, 375, 430, 768]) {
    const bad = [];
    for (const p of PAGES) {
      const { ctx, page } = await open(width, p);
      const o = await page.evaluate(async (sc) => {
        const s = eval(sc), out = new Set();
        for (let y = 0; y <= s.scrollHeight; y += 700) {
          s.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40));
          if (document.documentElement.scrollWidth > innerWidth + 1) out.add('page ' + document.documentElement.scrollWidth);
          if (s.scrollWidth > s.clientWidth + 1) out.add('scroller ' + s.scrollWidth);
        }
        return [...out];
      }, scroller);
      if (o.length) bad.push([p, o]);
      await ctx.close();
    }
    check(width + ' px: no horizontal scrolling on ' + PAGES.length + ' pages', bad.length === 0, bad);
  }

  // ── B. Homepage hero on every phone width ──
  console.log('\nB. Homepage hero');
  for (const width of PHONES) {
    const { ctx, page } = await open(width, '/', width <= 360 ? 640 : 800);
    const h = await page.evaluate(() => {
      const nav = document.getElementById('lpNav').getBoundingClientRect();
      const h1 = document.getElementById('ik-h1'), lines = Math.round(h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight));
      const cta = document.querySelector('.chx-hero2 [data-ik-cta="hero"]').getBoundingClientRect();
      const shown = (sel) => [...document.querySelectorAll(sel)].some((e) => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0);
      const r = h1.getBoundingClientRect(), wrap = document.querySelector('.chx-hero2 .ik-wrap').getBoundingClientRect();
      return { gap: Math.round(r.top - nav.bottom), lines, align: getComputedStyle(h1).textAlign, centre: Math.round((r.left + r.right) / 2 - (wrap.left + wrap.right) / 2),
        ctaBottom: Math.round(cta.bottom), ctaW: Math.round(cta.width), vw: innerWidth, vh: innerHeight, hero: Math.round(document.querySelector('.chx-hero2').getBoundingClientRect().height),
        flow: shown('.chx-flow'), platforms: shown('.chx-flow__plats li'),
        heroTop: Math.round(document.querySelector('.chx-hero2').getBoundingClientRect().top), above: Math.round(document.querySelector('.chx-hero2__copy').getBoundingClientRect().top - document.querySelector('.chx-hero2').getBoundingClientRect().top), below: Math.round(document.querySelector('.chx-hero2').getBoundingClientRect().bottom - document.querySelector('.chx-hero2__copy').getBoundingClientRect().bottom) };
    });
    check(width + ' px: headline centred, on two lines', h.lines === 2 && h.align === 'center' && Math.abs(h.centre) <= 1, h);
    check(width + ' px: "Get started" full width and above the fold', h.ctaBottom < h.vh && h.ctaW >= h.vw - 2 * 24 - 2, h);
    check(width + ' px: no platform row or diagram in the hero ("Works with" removed)', !h.flow && !h.platforms, h);
    check(width + ' px: hero fills the screen under the navbar, copy vertically centred', h.heroTop === 64 && Math.abs(h.hero - (h.vh - 64)) <= 1 && Math.abs(h.above - h.below) <= 6, h);
    await ctx.close();
  }

  // ── C. Problem visual and the six sections (375) ──
  console.log('\nC. Problem visual, six sections, logo swap');
  {
    const { ctx, page } = await open(375, '/');
    await page.evaluate(() => { const v = document.getElementById('view-landing'); v.scrollTop += document.querySelector('.chx-connect').getBoundingClientRect().top - 200; });
    await page.waitForTimeout(2600); // the reveals finish (the point comes last)
    const pr = await page.evaluate(() => {
      const wrap = document.querySelector('#problem .ik-wrap').getBoundingClientRect(), mid = (wrap.left + wrap.right) / 2;
      const hub = document.querySelector('.chx-connect__hub'), hr = hub.getBoundingClientRect(), ans = document.querySelector('.ik-problem__answer').getBoundingClientRect();
      const lis = [...hub.querySelectorAll('li')];
      const centres = ['.ik-problem__punch', '.ik-problem__answer', '.chx-connect__hub'].map((s) => { const b = document.querySelector(s).getBoundingClientRect(); return Math.round((b.left + b.right) / 2 - mid); });
      return { loose: getComputedStyle(document.querySelector('.chx-connect__loose')).display, lines: getComputedStyle(document.querySelector('.chx-connect__lines')).display,
        brand: getComputedStyle(hub.querySelector('.chx-connect__brand')).display, logos: [...hub.querySelectorAll('img')].filter((i) => i.getBoundingClientRect().height > 0).length,
        labels: lis.map((l) => l.textContent.trim()).join(), nums: lis.map((l) => getComputedStyle(l, '::before').content).join(), weight: +getComputedStyle(lis[0]).fontWeight, size: parseFloat(getComputedStyle(lis[0]).fontSize),
        stepRow: new Set(lis.map((l) => Math.round(l.getBoundingClientRect().top))).size === 1, answerFirst: ans.bottom <= hr.top, centres, align: getComputedStyle(document.querySelector('.ik-problem__lines')).textAlign };
    });
    check('problem: centred lines, point and answer, then the connected steps; no scattered chips or curved lines', pr.loose === 'none' && pr.lines === 'none' && pr.answerFirst && pr.align === 'center' && pr.centres.every((x) => Math.abs(x) <= 1), pr);
    check('connected steps: no CAMO logo or text; Research, Plan, Ads, Results numbered 1–4 on one line, larger and bolder (≥ 13 px, ≥ 600)', pr.brand === 'none' && pr.logos === 0 && pr.labels === 'Research,Plan,Ads,Results' && pr.nums.split(",").length === 4 && pr.nums.split(",").every((n) => n.includes("chxstep")) && pr.stepRow && pr.weight >= 600 && pr.size >= 13, pr);
    const calm = await page.evaluate(() => ({
      stepsOpaque: [...document.querySelectorAll('.ik-step')].every((s) => getComputedStyle(s).opacity === '1'),
      rail: getComputedStyle(document.querySelector('.ik-steps'), '::before').display,
      orbit: getComputedStyle(document.querySelector('.ik-net-wrap')).display, vsArrow: getComputedStyle(document.querySelector('.ik-vs__mid')).display,
      heads: [...document.querySelectorAll('#ik-home main .ik-head')].filter((h) => h.offsetParent).map((h) => getComputedStyle(h).textAlign),
      cards: [...document.querySelectorAll('#ik-home .ik-price__c, #ik-home .ik-step, #ik-home .ik-int, #ik-home .ik-4steps > li')].map((e) => getComputedStyle(e).textAlign),
    }));
    check('one centred design language: every section head, step, platform row and price card centred; no rail, orbit or arrow', calm.stepsOpaque && calm.rail === 'none' && calm.orbit === 'none' && calm.vsArrow === 'none' && calm.heads.length >= 8 && calm.heads.every((a) => a === 'center') && calm.cards.length >= 15 && calm.cards.every((a) => a === 'center'), calm);
    const step = async (i) => { await page.evaluate((i) => { const v = document.getElementById('view-landing'), s = document.querySelectorAll('.ik-step')[i]; v.scrollTop += s.getBoundingClientRect().top - innerHeight * 0.4; }, i); await page.waitForTimeout(450); };
    const states = [];
    for (const i of [0, 1, 2]) {
      await step(i);
      states.push(await page.evaluate(() => {
        const vis = document.querySelector('.ik-loop__visual'), logo = document.querySelector('#how .chx-logo');
        const tag = [...document.querySelectorAll('.ik-loop__tag')].find((t) => getComputedStyle(t).display !== 'none');
        return { h: Math.round(vis.getBoundingClientRect().height), top: Math.round(vis.getBoundingClientRect().top), alt: logo.classList.contains('is-alt'), count: document.querySelector('[data-ik-loop-count]').textContent, tag: tag && tag.textContent };
      }));
    }
    check('six sections: a slim sticky bar (≤ 90 px) at the top of the screen while reading', states.every((s) => s.h <= 90) && states.slice(1).every((s) => s.top >= 0 && s.top <= 80), states);
    check('six sections: the bar names the active section with its counter', states.map((s) => s.count + ' ' + s.tag).join() === '01 / 06 Overview,02 / 06 Campaigns,03 / 06 Creative Studio', states);
    check('logo colours: 01 original → 02 swapped → 03 original', states.map((s) => s.alt).join() === 'false,true,false', states);
    const imgs = await page.evaluate(() => [...document.querySelectorAll('#how .chx-logo img')].map((i) => [i.getAttribute('src'), i.naturalWidth]));
    check('the swap uses the official logo and its colour-swapped twin (both load)', JSON.stringify(imgs.map((i) => i[0])) === JSON.stringify(['/assets/camo/camo-symbol-large.png', '/assets/camo/camo-symbol-large-swap.png']) && imgs.every((i) => i[1] === 792), imgs);
    await ctx.close();
  }
  {
    const { ctx, page } = await open(1440, '/', 900);
    const d = await page.evaluate(() => ({ ring: Math.round(document.querySelector('.ik-loop__ringbox').getBoundingClientRect().width), sticky: getComputedStyle(document.querySelector('.ik-loop__visual')).position, wm: getComputedStyle(document.querySelector('.chx-flow__wires-m')).display, flow: getComputedStyle(document.querySelector('.chx-flow')).display, tags: [...document.querySelectorAll('.ik-loop__tag')].filter((t) => getComputedStyle(t).display !== 'none').length }));
    check('desktop keeps its layout: the ring with six tags, the desktop flow wires, the platform flow still shown', d.ring >= 300 && d.sticky === 'sticky' && d.wm === 'none' && d.tags === 6 && d.flow !== 'none', d);
    const hd = await page.evaluate(() => { const h = document.querySelector('.chx-hero2').getBoundingClientRect(), i = document.querySelector('.chx-hero2__in').getBoundingClientRect(); return { top: Math.round(h.top), h: Math.round(h.height), vh: innerHeight, above: Math.round(i.top - h.top), below: Math.round(h.bottom - i.bottom) }; });
    check('desktop 1440×900: hero fills the screen under the navbar, content vertically centred', hd.top === 64 && Math.abs(hd.h - (hd.vh - 64)) <= 1 && Math.abs(hd.above - hd.below) <= 6, hd);
    await ctx.close();
  }

  // ── D. Mobile menu ──
  console.log('\nD. Mobile menu');
  {
    const { ctx, page } = await open(375, '/');
    await page.click('#lpNav .lp-hamburger'); await page.waitForTimeout(700);
    const m = await page.evaluate(() => { const first = document.querySelector('#lpMobileMenu .lp-mm-nav > *').getBoundingClientRect(), nav = document.querySelector('#lpMobileMenu .lp-mm-nav').getBoundingClientRect(), btn = document.querySelector('#lpMobileMenu .lp-mm-cta').getBoundingClientRect(); return { first: Math.round(first.top), navW: Math.round(nav.width), btnW: Math.round(btn.width), btnH: Math.round(btn.height) }; });
    check('menu: first item right under the header (≤ 120 px), actions as wide as the list, ≥ 48 px tall', m.first <= 120 && Math.abs(m.navW - 2 * 24 - m.btnW) <= 2 && m.btnH >= 48, m);
    await ctx.close();
  }

  // ── E. Browser tab: just CAMO; previews keep their own titles ──
  console.log('\nE. Tab title');
  const files = [];
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (['node_modules', '.git', 'tests', 'assets'].includes(e.name) || e.name.startsWith('.')) continue; const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.html')) files.push(p); } })(ROOT);
  const notCamo = files.filter((f) => !/<title>CAMO<\/title>/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(ROOT, f));
  check('every HTML page (' + files.length + '): <title>CAMO</title>', files.length >= 55 && notCamo.length === 0, notCamo);
  const og = files.filter((f) => /id="ovOgTitle"|property="og:title"/.test(fs.readFileSync(f, 'utf8'))).map((f) => (fs.readFileSync(f, 'utf8').match(/property="og:title" content="([^"]*)"/) || [])[1]);
  check('link previews keep descriptive titles (og:title is not just "CAMO")', og.length >= 50 && og.every((t) => t && t !== 'CAMO' && t.length > 10), og.filter((t) => !t || t === 'CAMO').length);
  for (const p of ['/', '/pricing', '/login', '/learn/']) {
    const { ctx, page } = await open(375, p);
    const t = await page.evaluate(() => [document.title, (document.querySelector('meta[property="og:title"]') || {}).content]);
    check(p + ': tab reads "CAMO" after scripts ran; preview title stays descriptive', t[0] === 'CAMO' && t[1] && t[1] !== 'CAMO', t);
    await ctx.close();
  }

  await browser.close(); server.close();
  console.log(`\n${pass + fail} checks run, ${pass} passed, ${fail} failed.`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
