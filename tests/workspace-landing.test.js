/* ════════════════════════════════════════════════════════════════
   The 2026-11 "ad workspace" homepage: the workspace section (seven
   connected steps, each saying where the work happens), the plan roadmap,
   the assistant's facts in the first screen with its full profile in a
   drawer, the shorter final call to action without the list of agents, the
   shared design layer, and no "in development" claims for pages that exist.

   SAFE: this test's own static server; tests/_fence.js aborts every other
   request. No account, no API.
   RUN: node tests/workspace-landing.test.js
   ════════════════════════════════════════════════════════════════ */
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..');
const { chromium } = require('playwright');
const CHROME_PATH = process.env.TEST_CHROME_PATH || 'C:/Users/Aleck/AppData/Local/ms-playwright/chromium-1228/chrome-win64/chrome.exe';
let pass = 0, fail = 0;
function check(name, ok, info) { ok ? pass++ : fail++; console.log((ok ? 'PASS — ' : 'FAIL — ') + name + (ok || info === undefined ? '' : ' | ' + JSON.stringify(info).slice(0, 600))); }
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.vtt': 'text/vtt' };
const srv = http.createServer((q, r) => {
  let p = q.url.split('?')[0]; if (p === '/') p = '/index.html';
  let f = path.join(ROOT, p); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html';
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0, '127.0.0.1', async () => {
  const BASE = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
  require('./_fence').fenceBrowser(browser, BASE, { backend401: true });
  const errors = [];
  const open = async (w, h, p) => { const page = await browser.newPage({ viewport: { width: w, height: h } }); page.on('pageerror', (e) => errors.push(e.message)); await page.goto(BASE + (p || '/'), { waitUntil: 'load' }); await page.addStyleTag({ content: '.orv-cc{display:none!important}' }); await page.waitForTimeout(900); return page; };
  const scrollTo = (page, id) => page.evaluate((id) => { const v = document.getElementById('view-landing'); v.scrollTop += document.getElementById(id).getBoundingClientRect().top - 80; }, id);
  try {
    console.log('\n1. The six-section workspace (2026-12 visual pass)');
    let page = await open(1440, 900);
    const ws = await page.evaluate(() => {
      const s = document.getElementById('how');
      return { h2: s.querySelector('h2').textContent,
        steps: [...s.querySelectorAll('.ik-step')].map((li) => ({ name: li.querySelector('.ik-step__num').textContent.replace(/^\d+\s*·\s*/, '').trim(), num: li.querySelector('.ik-step__num').textContent.trim().slice(0, 2), line: (li.querySelector('h3 + p') || {}).textContent || '', pages: li.querySelectorAll('.ik-step__pages li').length, youGet: !!li.querySelector('.ik-step__out') })),
        legend: !!s.querySelector('.ik-legend'), workspaceGone: !document.getElementById('workspace'),
        shots: [...s.querySelectorAll('[data-ik-loop-screen] img')].map((i) => ({ src: i.getAttribute('src'), on: i.classList.contains('is-on'), alt: i.alt })),
        ow: !!document.querySelector('link[href="/css/ow-system.css"]'), owJs: !!window.owUI,
        heroCta: [...document.querySelectorAll('.ik-hero .ik-btn')].map((a) => a.getAttribute('href')) };
    });
    check('1.1 "Everything your advertising needs, in one place." with the six sections in the app’s order; the old seven-step block is gone', ws.h2 === 'Everything your advertising needs, in one place.' && ws.steps.map((x) => x.name).join('|') === 'Overview|Campaigns|Creative Studio|Analytics|Research|Autopilot' && ws.workspaceGone, ws.steps.map((x) => x.name));
    check('1.2 each section: its number, one short line (under 60 characters), its pages; no legend and no "You get" lines', ws.steps.every((x, i) => x.num === String(i + 1).padStart(2, '0') && x.line.length > 0 && x.line.length < 60 && x.pages >= 2 && !x.youGet) && !ws.legend, ws.steps);
    check('1.3 the block has no product screen of its own (the films below show the real app)', ws.shots.length === 0, ws.shots);
    check('1.5 the hero offers Get started and the live demo; the shared design layer (css/ow-system.css, js/ow-ui.js) is loaded', ws.heroCta.join() === '/signup,/demo' && ws.ow && ws.owJs, ws);
    await page.evaluate(() => { const v = document.getElementById('view-landing'); const st = document.querySelectorAll('#how .ik-step')[2]; v.scrollTop += st.getBoundingClientRect().top - innerHeight * 0.4; }); await page.waitForTimeout(900);
    const on = await page.evaluate(() => [...document.querySelectorAll('#how [data-ik-loop-screen] img')].findIndex((i) => i.classList.contains('is-on')));
    check('1.6 scrolling through the sections shows no extra screen', on === -1, on);

    console.log('\n2. AI: understand, analyze, recommend');
    const ai = await page.evaluate(() => { const s = document.getElementById('ai'); return { h2: s.querySelector('h2').textContent, stages: [...s.querySelectorAll('.ik-ai3 > li')].map((li) => ({ n: li.querySelector('.ik-ai3__n').textContent.replace(/^\d+/, '').trim(), t: li.querySelector('.ik-ai3__t').textContent, img: li.querySelector('img').getAttribute('src'), alt: li.querySelector('img').alt })), words: s.innerText.split(/\s+/).length }; });
    check('2.1 three connected stages, Understand → Analyze → Recommend, each one short line', ai.stages.map((x) => x.n).join() === 'Understand,Analyze,Recommend' && ai.stages.every((x) => x.t.length < 80), ai.stages);
    check('2.2 each stage shows a real app screen (file on disk), labelled as a sample workspace', ai.stages.every((x) => fs.existsSync(path.join(ROOT, x.img.slice(1))) && /sample workspace/.test(x.alt)), ai.stages);
    check('2.3 the section stays short (under 90 words)', ai.words < 90, ai.words);

    console.log('\n3. The assistant: facts first, profile in a drawer');
    await scrollTo(page, 'agents'); await page.waitForTimeout(1200);
    const ag = await page.evaluate(() => { const a = [...document.querySelectorAll('.ik-agent')].find((x) => !x.hidden); const vis = (el) => { const r = el.getBoundingClientRect(); return r.height > 0 && r.bottom <= innerHeight && r.top >= 0; };
      return { name: a.querySelector('.ik-agent__name').textContent, nameVis: vis(a.querySelector('.ik-agent__name')), skillsVis: vis(a.querySelector('.ik-agent__skills')), moreVis: vis(a.querySelector('[data-ik-profile]')), chatHidden: getComputedStyle(a.querySelector('.ik-chat')).display === 'none', h2: document.getElementById('ik-agents-title').textContent }; });
    check('3.1 heading: "Meet Your AI Assistant"', ag.h2 === 'Meet Your AI Assistant', ag.h2);
    const info = await page.evaluate(() => { const b = document.querySelector('[data-chx-info]'); b.click(); const pop = document.querySelector('[data-chx-pop]'); const a = [...pop.querySelectorAll('.ik-agent')].find((x) => !x.hidden); const r = a.querySelector('.ik-agent__skills').getBoundingClientRect(); const out = { open: pop.classList.contains('is-open'), expanded: b.getAttribute('aria-expanded'), skillsVis: r.height > 0 && r.bottom <= innerHeight, chatHidden: getComputedStyle(a.querySelector('.ik-chat')).display === 'none' }; b.click(); out.closed = !pop.classList.contains('is-open'); return out; });
    check('3.2 at 1440×900 the info button opens the assistant’s specialisation and strengths on screen, and closes again', info.open && info.expanded === 'true' && info.skillsVis && info.chatHidden && info.closed, info);
    check('3.3 the showcase stays minimal: no "View full profile" button on screen', !ag.moreVis, ag);

    console.log('\n4. Final call to action');
    const fin = await page.evaluate(() => { const s = document.getElementById('start'); return { h2: s.querySelector('h2').textContent, team: !!s.querySelector('.ik-team, [data-agent]'), h: Math.round(s.getBoundingClientRect().height), links: [...s.querySelectorAll('a')].map((a) => a.getAttribute('href')) }; });
    check('4.1 "Bring your advertising together."; no list of agents; Get started and Log in stay', fin.h2 === 'Bring your advertising together.' && !fin.team && fin.links.join() === '/signup,/login', fin);
    check('4.2 the section is shorter (under 640px at 1440 wide)', fin.h < 640, fin.h);

    console.log('\n5. Accuracy and layout');
    const html = ['index.html', 'home.html', 'product.html', 'business.html', 'create.html', 'research.html', 'campaigns.html', 'faq.html', 'solutions/connected-workflow.html', 'solutions/plan-to-content.html', 'solutions/advertising-campaigns.html'].map((f) => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]);
    const dev = html.filter(([, s]) => /In development|Not in the app yet|still in development|is in development/.test(s)).map(([f]) => f);
    check('5.1 no page claims that Progress, My Content, Insights or Campaign Builder are "in development" (they are in the app)', dev.length === 0, dev);
    for (const [w, h, want] of [[1440, 900, 4], [800, 1000, 2], [390, 844, 1]]) {
      const p2 = await open(w, h);
      const m = await p2.evaluate(() => ({ ov: document.documentElement.scrollWidth - innerWidth, inner: (() => { const v = document.getElementById('view-landing'); return v.scrollWidth - v.clientWidth; })(), trust: getComputedStyle(document.querySelector('.ik-trust__list')).gridTemplateColumns.split(' ').length }));
      check(`5.${w} ${w}px: no horizontal overflow; the trust strip reflows to ${want} column${want === 1 ? '' : 's'}`, m.ov <= 0 && m.inner <= 0 && m.trust === want, m);
      await p2.close();
    }
    check('Z. no page errors', errors.length === 0, errors);
  } catch (e) { console.error(e); fail++; }
  finally { await browser.close(); srv.close(); console.log(`\n${pass + fail} checks run, ${pass} passed, ${fail} failed.`); process.exit(fail ? 1 : 0); }
});
