/* ════════════════════════════════════════════════════════════════
   Landing page (Ink & Signal): home.html / #view-landing, css/landing.css,
   js/landing.js.
   Checks: section order (no pricing section, FAQ present), one H1, CTA
   routes (/signup, /login), the CAMO assistant section, the workflow
   loop and its rail, product films, FAQ disclosure, dot field (draws,
   animates only on screen, still under reduced motion, no static copy
   under a live canvas, only in hero / problem band / final CTA), reveals that replay on re-entry, consent (no Google tag before
   Accept, one tag after, no conversion events), no-JavaScript rendering,
   mobile layout (no horizontal overflow, CTA above the fold), contrast,
   and the pricing page still rendering its plans.
   Own Netlify-like server (applies _redirects, like tests/seo-site.test.js)
   + tests/_fence.js: nothing leaves the browser except static CDN GETs.
   RUN: node tests/landing.test.js
   ════════════════════════════════════════════════════════════════ */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8894, BASE = 'http://127.0.0.1:' + PORT;
const CHROME_PATH = process.env.TEST_CHROME_PATH || 'C:/Users/Aleck/AppData/Local/ms-playwright/chromium-1228/chrome-win64/chrome.exe';
let pass = 0, fail = 0;
function check(name, cond, detail) { if (cond) { pass++; console.log('PASS — ' + name); } else { fail++; console.log('FAIL — ' + name + (detail !== undefined ? ' | ' + JSON.stringify(detail).slice(0, 400) : '')); } }

const rules = fs.readFileSync(path.join(ROOT, '_redirects'), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.mp4': 'video/mp4', '.json': 'application/json', '.xml': 'application/xml', '.woff2': 'font/woff2' };
const served = [];
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(q.url.split('?')[0]); served.push(p);
  const r = rules.find((x) => x[0] === p && /^200/.test(x[2])); if (r) p = r[1];
  let f = path.join(ROOT, p);
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); } catch (_) { if (fs.existsSync(f + '.html')) f += '.html'; }
  fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); s.end(e ? 'not found' : b); });
});

const lum = (rgb) => { const [r, g, b] = rgb.map((c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const rgb = (s) => (s.match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);

async function main() {
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  const browser = await chromium.launch({ executablePath: CHROME_PATH });
  require('./_fence').fenceBrowser(browser, BASE);
  const REJECT = { v: 1, ads: false, stats: false, at: '2026-10-28T00:00:00.000Z' };

  async function open(opts = {}) {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1440, height: 900 } }, opts.ctx || {}));
    const page = await ctx.newPage();
    const errors = [], gtag = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('https://www.googletagmanager.com/gtag/js**', (r) => { gtag.push(r.request().url()); r.fulfill({ status: 200, contentType: 'application/javascript', body: 'window.__gtagStub=1;' }); });
    if (opts.consent !== null) await page.addInitScript((c) => { try { localStorage.setItem('orv_consent_v1', JSON.stringify(c)); } catch (_) {} }, opts.consent || REJECT);
    await page.goto(BASE + (opts.path || '/'), { waitUntil: 'load' });
    await page.waitForTimeout(opts.wait || 1500);
    return { ctx, page, errors, gtag };
  }
  const scrollTo = (page, id, extra = 0) => page.evaluate(([i, x]) => { const v = document.getElementById('view-landing'); v.scrollTop = document.getElementById(i).offsetTop + x; }, [id, extra]);

  // ── A. Structure, routes, content ──
  console.log('── A. Structure ──');
  let { ctx, page, errors, gtag } = await open();
  const st = await page.evaluate(() => {
    const ik = document.getElementById('ik-home');
    return {
      order: [...ik.querySelectorAll('main > section')].map((s) => s.id),
      footer: !!ik.querySelector('footer.site-foot') /* the shared public footer */, header: !!document.getElementById('lpNav'),
      h1: [...document.querySelectorAll('h1')].map((h) => h.textContent.trim()),
      js: ik.classList.contains('ik-js'),
      pricing: { grid: !!document.getElementById('lpPricingGrid'), sections: [...ik.querySelectorAll('[id*="pricing" i], [class*="pricing" i]')].length, perMonth: /\/\s?mo\b|per month|€\s?\d+\s?\/|\bmonthly price/i.test(ik.innerText.replace(/€400 a month/, '')), link: !!ik.querySelector('a[href="/pricing"]') },
      faq: ik.querySelectorAll('#faq details').length,
      agents: [...ik.querySelectorAll('.ik-agent')].length, camo: (ik.querySelector('#agents h2') || {}).textContent || '', camoLogo: !!ik.querySelector('#agents img[src*="camo-symbol"]'),
      signup: [...ik.querySelectorAll('a.ik-btn--primary, .ik-team a')].map((a) => a.getAttribute('href')),
      login: [...ik.querySelectorAll('a')].filter((a) => /log in/i.test(a.textContent)).map((a) => a.getAttribute('href')),
      navAgents: [...document.querySelectorAll('#lpNav a, #lpMobileMenu a')].filter((a) => /#agents/.test(a.getAttribute('href') || '') || /^\s*Agents\s*$/.test(a.textContent)).length,
      navCta: (document.querySelector('#lpNav .lp-cta-btn') || {}).textContent, navLogin: (document.querySelector('#lpNav .lp-nav-login') || {}).textContent,
      navPricing: !!document.querySelector('#lpNav a[href="/pricing"]') && !!document.querySelector('#lpMobileMenu a[href="/pricing"]'), navLogo: !!document.querySelector('#lpNav .lp-logo .lp-logo-mark'),
      cookieLink: !!ik.querySelector('footer [data-cookie-settings]'), consentFirst: document.head.querySelector('script').getAttribute('src'),
      title: document.title, canonical: (document.querySelector('link[rel="canonical"]') || {}).href, desc: (document.querySelector('meta[name="description"]') || {}).content,
      landingCss: !!document.querySelector('#view-landing link[href="/css/landing.css"]'), oldLanding: !!document.getElementById('ov-system') || !!document.getElementById('ov-pillars'),
    };
  });
  check('sections in the approved order (2026-12 homepage v2): hero, clients (one workspace per client, 2026-12-15), dashboard, ad platforms (reviews hidden), AI research, trust strip, real product, ad creation, campaign management, AI assistant, analytics, automations, pricing preview, FAQ, final CTA (+ header, footer); "Everything works together" removed', JSON.stringify(st.order) === JSON.stringify(['top', 'clients', 'dashboard', 'integrations', 'reviews', 'ai-research', 'trust', 'inside', 'ad-creation', 'campaign-management', 'agents', 'analytics', 'automations', 'pricing-preview', 'faq', 'start']) && st.footer && st.header, st.order);
  check('homepage pricing: the two plan cards of /pricing (one section, no second #lpPricingGrid); /pricing linked', !st.pricing.grid && st.pricing.sections <= 2 && st.pricing.link, st.pricing);
  check('FAQ present (14 questions, incl. who it is for, keeping clients apart, cost per client, the marketing plan and "What if CAMO isn’t right for me?")', st.faq === 14, st.faq);
  check('exactly one H1: "All your clients’ ads. One place."', st.h1.length === 1 && st.h1[0].replace(/\s+/g, ' ') === 'All your clients’ ads. One place.', st.h1);
  check('one assistant, CAMO, with the chameleon logo (no six-assistant carousel)', st.agents === 0 && st.camo === 'Meet CAMO, your AI assistant.' && st.camoLogo, { agents: st.agents, camo: st.camo, logo: st.camoLogo });
  check('every Start CTA goes to /signup; Log in goes to /login', st.signup.length >= 2 && st.signup.every((h) => h === '/signup') && st.login.length >= 1 && st.login.every((h) => h === '/login'), st);
  check('header: no Agents link (desktop or mobile); logo, Pricing, Log in and Get started kept (paid-only: no "Start free")', st.navAgents === 0 && st.navLogo && st.navPricing && /Log in/.test(st.navLogin) && /Get started/.test(st.navCta) && !/free/i.test(st.navCta), [st.navAgents, st.navCta, st.navLogin]);

  // Product positioning: one platform, ONE chosen assistant, no team.
  const pos = await page.evaluate(() => {
    const ik = document.getElementById('ik-home'), text = ik.innerText;
    const faqQs = [...ik.querySelectorAll('#faq summary')].map((s) => s.textContent.trim());
    return {
      banned: (text.match(/one team|your team|team is ready|led by|works with (scout|vector|nova|momentum|metric|flux)|work together|working together|collaborat|hand(s|ing)? (it )?(off|over)|share what they learn|six ai marketers/gi) || []),
      faqOne: faqQs.includes('Do I have to choose an assistant?'),
      stepsAgent: document.querySelectorAll('.ik-step[data-agent], .ik-loop__tag[style*="--sc"], .ik-ring--loop .ik-seg[style*="--sc"]').length,
      heroRingAgent: document.querySelectorAll('.ik-hero .ik-seg[style*="--sc"], .ik-hero__agents').length,
      founder: !!ik.querySelector('.ik-founder, #trust img, #trust aside'),
      capsText: [...ik.querySelectorAll('.ik-shot__cap')].map((c) => c.textContent.trim()),
      chatLine: /Oriven Chat, on the Creator plan/.test(text),
      oldChats: ik.querySelectorAll('.ik-chat').length,
    };
  });
  check('no team / collaboration / section-ownership wording anywhere on the page', pos.banned.length === 0, pos.banned);
  check('the FAQ says there is one assistant, CAMO, and nothing to choose', pos.faqOne);
  check('workflow and hero ring carry no per-assistant colours (Volt only)', pos.stepsAgent === 0 && pos.heroRingAgent === 0, pos);
  check('trust section: founder card removed', !pos.founder);
  check('product films: each caption is only an "Explore …" link; the Oriven Chat line is gone', pos.capsText.length === 6 && pos.capsText.every((c) => /^Explore (Overview|Campaigns|Creative Studio|Analytics|Research|Autopilot)$/.test(c)) && !pos.chatLine, pos.capsText);
  check('consent.js is still the first script in <head>; footer keeps Cookie settings', st.consentFirst === '/js/consent.js' && st.cookieLink, st.consentFirst);
  check('SEO head kept: title, canonical /, description', /CAMO/.test(st.title) && st.canonical === 'https://joincamo.com/' && st.desc.length > 60, [st.title, st.canonical]);
  check('new landing styles loaded; previous landing sections gone', st.landingCss && !st.oldLanding);
  check('no JavaScript errors on the homepage', errors.length === 0, errors);
  check('Google tag not loaded with advertising rejected', gtag.length === 0, gtag);

  // ── B2. Dot pattern, reveals ──
  console.log('── B2. Dot pattern, reveals ──');
  await page.evaluate(() => { const v = document.getElementById('view-landing'); v.scrollTop += document.getElementById('agents').getBoundingClientRect().top - 120; });
  await page.waitForTimeout(1600);
  const crt = await page.evaluate(() => {
    return {
      fields: [...document.querySelectorAll('.ik-field')].map((c) => c.dataset.field).join(),
      selectorDots: document.querySelectorAll('#agents .ik-field').length + (getComputedStyle(document.getElementById('agents'), '::before').backgroundImage !== 'none' ? 1 : 0),
      heroFallback: getComputedStyle(document.querySelector('.ik-hero'), '::before').opacity, heroLive: document.querySelector('.ik-hero').classList.contains('ik-live'),
    };
  });
  check('dot pattern: purple/green dot fields behind the hero and the final CTA only; none in the CAMO section', crt.fields === 'hero,final' && crt.selectorDots === 0, crt);
  check('hero: no dot lattice behind the purple/green split', crt.heroFallback === '0' || !crt.heroLive, crt);
  // The analytics section's screenshot is the element under test.
  const ruleState = () => page.evaluate(() => document.querySelector('#analytics [data-reveal]').classList.contains('is-in'));
  const toRules = () => page.evaluate(() => { const v = document.getElementById('view-landing'); v.scrollTop += document.querySelector('#analytics [data-reveal]').getBoundingClientRect().top - 200; });
  await toRules(); await page.waitForTimeout(1000); const rv1 = await ruleState();
  await page.evaluate(() => { document.getElementById('view-landing').scrollTop = 0; }); await page.waitForTimeout(700); const rv2 = await ruleState();
  await toRules(); await page.waitForTimeout(1000); const rv3 = await ruleState();
  check('scroll reveals play again when an element re-enters view', rv1 && !rv2 && rv3, [rv1, rv2, rv3]);

  // ── C. Workflow loop, films, FAQ ──
  console.log('── C. Loop, films, FAQ ──');
  check('"Everything works together" is gone (no #how, no workflow loop)', await page.evaluate(() => !document.getElementById('how') && !document.querySelector('[data-ik-loop], .ik-step')));
  await page.evaluate(() => { const v = document.getElementById('view-landing'); v.scrollTop += document.querySelector('[data-lv-orbit]').getBoundingClientRect().top - 120; });
  await page.waitForTimeout(800);
  const orb1 = await page.evaluate(() => ({ nodes: [...document.querySelectorAll('.lv-orbit__node')].map((n) => n.querySelector('.lv-orbit__name').textContent.trim()), on: [...document.querySelectorAll('.lv-orbit__node')].findIndex((n) => n.classList.contains('is-on')), count: document.querySelectorAll('.lv-orbit__node.is-on').length }));
  await page.waitForTimeout(2600);
  const orb2 = await page.evaluate(() => [...document.querySelectorAll('.lv-orbit__node')].findIndex((n) => n.classList.contains('is-on')));
  check('AI research: CAMO in the centre with six research circles; one lights at a time and the loop moves on', orb1.nodes.join('|') === 'Competitor Research|Ad Research|Audience Research|Idea to Test|Source Check|Research Insights' && orb1.count === 1 && orb2 !== orb1.on && orb2 >= 0, [orb1, orb2]);
  // Ad carousel: infinite, three visible, the centre one in focus.
  await scrollTo(page, 'ad-creation'); await page.waitForTimeout(400);
  check('ad carousel: no pause button next to the arrows', await page.evaluate(() => !document.querySelector('[data-lv-car-play], .lv-car__play') && document.querySelectorAll('.lv-car__nav .ik-arrow').length === 2));
  await page.hover('[data-lv-car]'); await page.waitForTimeout(200); // hovering holds the autoplay
  const car0 = await page.evaluate(() => document.querySelector('[data-lv-car-n]').textContent);
  await page.click('[data-lv-car-prev]'); await page.waitForTimeout(700);
  const car1 = await page.evaluate(() => ({ n: document.querySelector('[data-lv-car-n]').textContent, slides: document.querySelectorAll('.lv-car__slide').length, center: document.querySelectorAll('.lv-car__slide.is-center').length, side: document.querySelectorAll('.lv-car__slide.is-side').length, scroll: (() => { const t = document.querySelector('.lv-car'); return t.scrollWidth > t.clientWidth && getComputedStyle(t).overflowX !== 'hidden'; })() }));
  check('ad carousel: 12 example ads, one in the centre and two beside it, the left arrow steps back (wrapping round), no scrollbar', car1.n === String(car0 === '1' ? 12 : +car0 - 1) && car1.slides === 12 && car1.center === 1 && car1.side === 2 && !car1.scroll, [car0, car1]);
  // Analytics: an interactive Performance Overview with simulated data, entirely in the page.
  const reqA = served.length;
  await scrollTo(page, 'analytics'); await page.waitForTimeout(500);
  const pvRead = () => page.evaluate(() => ({ sel: [...document.querySelectorAll('[data-pv]')].filter((t) => t.getAttribute('aria-selected') === 'true').map((t) => t.dataset.pv), vals: [...document.querySelectorAll('[data-pv-m]')].map((t) => t.dataset.pvM + '=' + t.querySelector('[data-pv-v]').textContent), line: document.querySelector('[data-pv-line]').getAttribute('d'), ct: document.querySelector('[data-pv-ct]').textContent, tag: (document.querySelector('.lv-pv__tag') || {}).textContent, imgs: document.querySelectorAll('#analytics img').length }));
  const pv0 = await pvRead();
  check('analytics: the Performance Overview preview replaces the screenshots: six platforms, Google Ads selected, six figures (Spend, Impressions, Clicks, Conversions, ROAS, CPA), a drawn chart, labelled sample data', pv0.sel.join() === 'google' && pv0.vals.map((v) => v.split('=')[0]).join() === 'spend,impressions,clicks,conversions,roas,cpa' && pv0.vals.every((v) => /=.+\d/.test(v)) && pv0.line.length > 100 && pv0.tag === 'Sample data' && pv0.imgs === 0 && (await page.evaluate(() => document.querySelectorAll('[data-pv]').length)) === 6, pv0);
  await page.click('[data-pv="meta"]'); await page.waitForTimeout(800);
  const pv1 = await pvRead();
  check('analytics: choosing Meta Ads highlights it and updates every figure and the chart', pv1.sel.join() === 'meta' && pv1.vals.every((v, i) => v !== pv0.vals[i]) && pv1.line !== pv0.line, [pv0.vals, pv1.vals]);
  await page.focus('[data-pv="meta"]'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(800);
  const pv2 = await pvRead();
  check('analytics: arrow keys move between platforms (Meta → TikTok)', pv2.sel.join() === 'tiktok' && pv2.vals[0] !== pv1.vals[0], pv2.sel);
  await page.click('[data-pv-m="spend"]'); await page.waitForTimeout(800);
  const pv3 = await pvRead();
  check('analytics: choosing a figure charts it per day', pv3.ct === 'Spend per day' && pv3.line !== pv2.line && (await page.getAttribute('[data-pv-m="spend"]', 'aria-pressed')) === 'true', pv3.ct);
  const pvBox = await page.$eval('.lv-pv__plot', (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 }; });
  await page.mouse.move(pvBox.x, pvBox.y); await page.waitForTimeout(150);
  const tipTxt = await page.evaluate(() => { const t = document.querySelector('[data-pv-tip]'); return t.hidden ? null : t.textContent; });
  check('analytics: hovering the chart shows that day and its value', !!tipTxt && /€\d/.test(tipTxt), tipTxt);
  check('analytics: the preview sends no requests (simulated data only)', served.slice(reqA).every((p) => !/^\/api\//.test(p)), served.slice(reqA).filter((p) => /^\/api\//.test(p)));
  // Autopilot rule builder: a local preview only (no request leaves the page).
  const reqBefore = served.length;
  await scrollTo(page, 'automations'); await page.waitForTimeout(400);
  await page.check('input[name="lv-if"][value="roas-above"]', { force: true });
  await page.click('[data-lv-rb-next]');
  await page.$eval('[data-lv-rb-range]', (r) => { r.value = '4'; r.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.click('[data-lv-rb-next]');
  await page.check('input[name="lv-then"][value="increase"]', { force: true });
  await page.click('[data-lv-rb-next]');
  await page.check('input[name="lv-mode"][value="act"]', { force: true });
  await page.click('[data-lv-rb-next]'); await page.waitForTimeout(200);
  const rb = await page.evaluate(() => ({ sentence: document.querySelector('[data-lv-rb-sentence]').textContent, mode: document.querySelector('[data-lv-rb-sum-mode]').textContent }));
  check('Autopilot rule builder: condition → value → action → settings → summary, in plain words, with nothing sent', /ROAS rises above 4\.0×/.test(rb.sentence) && /raise the daily budget by 20%/.test(rb.sentence) && /Act within limits/.test(rb.mode) && served.slice(reqBefore).every((p) => !/^\/api\//.test(p)), rb);
  await scrollTo(page, 'inside'); await page.waitForTimeout(300);
  await page.click('#ik-shot-tab-campaigns');
  const shot = await page.evaluate(() => ({ active: (document.querySelector('.ik-shot.is-active') || {}).id, cap: (document.querySelector('.ik-shot__cap.is-active') || {}).dataset, name: document.querySelector('[data-ik-shot-name]').textContent, sel: document.querySelector('#ik-shot-tab-campaigns').getAttribute('aria-selected') }));
  check('product tabs switch the film, caption and frame label (Campaigns)', shot.active === 'shot-campaigns' && shot.cap.cap === 'campaigns' && shot.name === 'Campaigns' && shot.sel === 'true', shot);
  // The tabs hold the section screen recordings (tools/product-films.js; tests/product-films.test.js covers playback in depth).
  await page.waitForTimeout(1500);
  const films = await page.evaluate(() => [...document.querySelectorAll('.ik-shot')].map((s) => { const v = s.querySelector('video.ik-film'); const r = s.querySelector('.ik-shot__media').getBoundingClientRect(); return { id: s.id, src: v && v.querySelector('source').getAttribute('src'), poster: v && v.getAttribute('poster'), muted: v && v.muted, loop: v && v.loop, playing: v && !v.paused, ar: r.height ? +(r.width / r.height).toFixed(2) : 'hidden', play: !!s.querySelector('[data-ik-play]') }; }));
  const KEYS = ['overview', 'campaigns', 'creative-studio', 'analytics', 'research', 'autopilot'];
  check('each section tab holds its own screen recording and poster (tracked assets), muted and looping, 16:9; no tutorial Play button', films.length === 6 && films.every((f, i) => f.id === 'shot-' + KEYS[i] && f.src === '/assets/films/product/' + KEYS[i] + '.mp4' && f.poster === '/assets/films/product/' + KEYS[i] + '.jpg' && f.muted && f.loop && !f.play && (f.ar === 'hidden' || f.ar === 1.78) && fs.existsSync(path.join(ROOT, f.src))), films);
  check('the visible tab (Campaigns) plays; only its recording was downloaded', films[1].playing && served.filter((p) => /\/assets\/films\/product\/.*\.mp4$/.test(p)).every((p) => /\/assets\/films\/product\/(overview|campaigns)\.mp4$/.test(p)), served.filter((p) => /\.mp4$/.test(p)));
  await scrollTo(page, 'faq'); await page.waitForTimeout(200);
  await page.locator('#faq summary', { hasText: 'Which advertising platforms are supported?' }).click();
  const qa = await page.evaluate(() => { const d = [...document.querySelectorAll('#faq details')].find((x) => /Which advertising platforms/.test(x.querySelector('summary').textContent)); return { open: d.open, text: d.textContent }; });
  check('FAQ opens on click and answers with the supported platforms', qa.open && /Google Ads, Meta Ads \(Facebook and Instagram\), TikTok Ads, Pinterest Ads, Snapchat Ads and ChatGPT Ads/.test(qa.text), qa);
  await page.focus('#faq details:nth-of-type(1) summary'); await page.keyboard.press('Enter');
  check('FAQ is keyboard-operable', await page.evaluate(() => document.querySelectorAll('#faq details')[0].open));

  // ── D. Header link, dot field ──
  console.log('── D. Header + dot field ──');
  await page.evaluate(() => { document.getElementById('view-landing').scrollTop = 0; }); await page.waitForTimeout(300);
  const nav = await page.evaluate(() => { const a = document.querySelector('.ik-hero .ik-btn--ghost'); return { text: a && a.textContent.trim(), href: a && a.getAttribute('href') }; });
  check('hero secondary action "See the live demo" links to /demo', nav.text === 'See the live demo' && nav.href === '/demo', nav);
  // CAMO: the hero is the purple/green split and the problem band became the connection visual,
  // so the only dot field left is the one behind the final call to action.
  await scrollTo(page, 'start', 200); await page.waitForTimeout(1200);
  const snap = () => page.evaluate(() => { const c = document.querySelector('canvas[data-field="final"]'); return c.toDataURL().length + ':' + c.toDataURL().slice(-60); });
  const handles = await page.evaluate(() => [...document.querySelectorAll('.ik-field')].every((c) => getComputedStyle(c).pointerEvents === 'none'));
  check('dot canvases never intercept clicks (pointer-events: none)', handles);
  const f1 = await snap(); await page.waitForTimeout(500); const f2 = await snap();
  check('final CTA dot field is drawn and animates while on screen', await page.evaluate(() => document.querySelector('canvas[data-field="final"]').classList.contains('is-on')) && f1 !== f2);
  await page.evaluate(() => { document.getElementById('view-landing').scrollTop = 0; }); await page.waitForTimeout(800); const g1 = await snap(); await page.waitForTimeout(500); const g2 = await snap();
  check('final CTA dot field stops drawing when scrolled off screen', g1 === g2);
  const dots = await page.evaluate(() => { const c = document.querySelector('canvas[data-field="final"]'); return { w: c.width, h: c.height, dpr: devicePixelRatio, cssW: c.clientWidth }; });
  check('canvas backing store capped at DPR 2', dots.w <= Math.ceil(dots.cssW * 2), dots);
  await ctx.close();

  // ── E. Consent + conversion tracking on the landing page ──
  console.log('── E. Consent ──');
  ({ ctx, page, errors, gtag } = await open({ consent: null }));
  const c0 = await page.evaluate(() => ({ banner: !!document.querySelector('.orv-cc'), gtagScripts: document.querySelectorAll('script[src*="googletagmanager"]').length, def: (window.dataLayer || []).find((a) => a[0] === 'consent' && a[1] === 'default') }));
  check('first visit: consent banner shown, Google tag not loaded, Consent Mode defaults denied', c0.banner && c0.gtagScripts === 0 && gtag.length === 0 && c0.def && c0.def[2].ad_storage === 'denied', c0);
  await page.click('.orv-cc [data-cc-act="accept"]'); await page.waitForTimeout(500);
  // (Accept all also turns on visitor analytics, which loads Google Tag Manager: tests/gtm-consent.test.js)
  const c1 = await page.evaluate(() => ({ gtagScripts: document.querySelectorAll('script[src*="googletagmanager.com/gtag/js"]').length, cfg: (window.dataLayer || []).filter((a) => a[0] === 'config').map((a) => a[1]), conv: (window.dataLayer || []).filter((a) => a[0] === 'event').map((a) => a[1]) }));
  check('Accept: one Google tag (AW-18538836764), no conversion or other events from the landing page', c1.gtagScripts === 1 && gtag.length === 1 && /id=AW-18538836764$/.test(gtag[0]) && c1.cfg.join() === 'AW-18538836764' && c1.conv.length === 0, c1);
  await page.click('.ik-hero a.ik-btn--primary'); await page.waitForURL(/\/signup$/, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(800);
  check('hero Start free opens the existing signup page (form visible)', /\/signup$/.test(page.url()) && await page.evaluate(() => { const v = document.getElementById('view-signup'); return !!v && getComputedStyle(v).display !== 'none' && !!document.getElementById('auEmailSignup'); }), page.url());
  check('signup page: no conversion fired just by arriving', await page.evaluate(() => !(window.dataLayer || []).some((a) => a[0] === 'event' && a[1] === 'conversion')));
  await ctx.close();

  // ── F. Reduced motion, no JavaScript, mobile, contrast ──
  console.log('── F. Reduced motion / no JS / mobile / contrast ──');
  ({ ctx, page, errors } = await open({ ctx: { reducedMotion: 'reduce' } }));
  await page.waitForTimeout(600);
  const rm = await page.evaluate(() => { const h = document.querySelector('[data-chx-hero]'); return { done: h.classList.contains('chx-done'), anims: h.getAnimations({ subtree: true }).length, field: !!h.querySelector('canvas[data-field="hero"]'), flow: h.querySelectorAll('.lv-hub [class*="lv-hub__node--"]').length === 6 && !!h.querySelector('.lv-hub__camo') && !h.querySelector('figcaption') }; });
  check('reduced motion: the hero (dot field, message, platform circles) is shown at once, with no animation at all', rm.done && rm.anims === 0 && rm.field && rm.flow, rm);
  check('reduced motion: no entrance motion, content visible', await page.evaluate(() => !document.getElementById('ik-home').classList.contains('ik-motion') && [...document.querySelectorAll('[data-reveal]')].every((e) => getComputedStyle(e).opacity === '1')));
  await ctx.close();

  // If js/landing.js never arrives, the page must not stay hidden behind its entrance motion.
  ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }); page = await ctx.newPage();
  await page.route('**/js/landing.js', (r) => r.abort());
  await page.goto(BASE + '/', { waitUntil: 'load' }); await page.waitForTimeout(4600);
  check('landing.js blocked: motion switches itself off, every revealed block is visible', await page.evaluate(() => !document.getElementById('ik-home').classList.contains('ik-motion') && [...document.querySelectorAll('[data-reveal]')].every((e) => getComputedStyle(e).opacity === '1')));
  await ctx.close();

  ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } }); page = await ctx.newPage();
  await page.goto(BASE + '/', { waitUntil: 'load' });
  const nj = await page.evaluate(() => { const v = document.getElementById('view-landing'); const h = document.querySelector('h1'); return { visible: getComputedStyle(v).display !== 'none' && h.getBoundingClientRect().height > 0, agents: (() => { const h = document.querySelector('#agents h2'); return h && h.getBoundingClientRect().height > 0 ? 1 : 0; })(), faq: document.querySelectorAll('#faq details').length, cta: (document.querySelector('.ik-hero a.ik-btn--primary') || {}).getAttribute && document.querySelector('.ik-hero a.ik-btn--primary').getAttribute('href') }; });
  check('no JavaScript: homepage content visible, CAMO’s section readable, FAQ present, CTA is a real link', nj.visible && nj.agents === 1 && nj.faq === 14 && nj.cta === '/signup', nj);
  await ctx.close();

  ({ ctx, page, errors } = await open({ ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }));
  const mob = await page.evaluate(() => { const v = document.getElementById('view-landing'); const cta = document.querySelector('.ik-hero a.ik-btn--primary').getBoundingClientRect(); return { overflow: v.scrollWidth - v.clientWidth, ctaBottom: Math.round(cta.bottom), vh: innerHeight, minTap: Math.min(...[...document.querySelectorAll('.ik-arrow, .ik-pager [role="tab"], .ik-btn')].map((b) => Math.min(b.getBoundingClientRect().width, b.getBoundingClientRect().height)).filter((n) => n > 0)) }; });
  check('mobile 390px: no horizontal overflow, Start free above the fold, tap targets ≥ 40px', mob.overflow <= 0 && mob.ctaBottom < mob.vh && mob.minTap >= 40, mob);
  check('mobile: no JavaScript errors', errors.length === 0, errors);
  await ctx.close();

  ({ ctx, page } = await open());
  const pairs = await page.evaluate(() => {
    const css = (el, p) => getComputedStyle(el)[p];
    const bg = css(document.querySelector('.ik'), 'backgroundColor');
    const pick = (sel) => document.querySelector(sel);
    return {
      bg, h1: css(pick('.ik-h1'), 'color'), lead: css(pick('.ik-hero__sub'), 'color'), note: css(pick('.ik-note'), 'color'), meta: css(pick('.lv-orbit__name'), 'color'),
      btnFg: css(pick('.ik-hero a.ik-btn--primary'), 'color'), btnBg: css(pick('.ik-hero a.ik-btn--primary'), 'backgroundColor'),
      heroBg: css(pick('.chx-hero2'), 'backgroundColor'), finalBtnBg: css(pick('#start a.ik-btn--primary'), 'backgroundColor'), finalBtnFg: css(pick('#start a.ik-btn--primary'), 'color'),
      ghostBorder: css(pick('.ik-hero a.ik-btn--ghost'), 'borderTopColor'), flux: getComputedStyle(pick('.ik')).getPropertyValue('--flux'),
    };
  });
  const B = rgb(pairs.bg);
  const HB = rgb(pairs.heroBg); // the hero copy sits on the light hero ground
  const cr = { h1: contrast(rgb(pairs.h1), HB), lead: contrast(rgb(pairs.lead), HB), note: contrast(rgb(pairs.note), B), meta: contrast(rgb(pairs.meta), B), button: contrast(rgb(pairs.btnFg), rgb(pairs.btnBg)), ghostBorder: contrast(rgb(pairs.ghostBorder), HB) };
  check('contrast: headline, body and notes ≥ 4.5:1; primary button text ≥ 4.5:1; control border ≥ 3:1', cr.h1 >= 7 && cr.lead >= 4.5 && cr.note >= 4.5 && cr.meta >= 4.5 && cr.button >= 4.5 && cr.ghostBorder >= 3, Object.fromEntries(Object.entries(cr).map(([k, v]) => [k, +v.toFixed(2)])));
  check('CAMO purple carries the actions: purple primary button in the hero and in the final call to action', pairs.btnBg === 'rgb(112, 65, 200)' && pairs.finalBtnBg === 'rgb(112, 65, 200)' && contrast(rgb(pairs.finalBtnFg), rgb(pairs.finalBtnBg)) >= 4.5, pairs);
  await page.goto(BASE + '/pricing', { waitUntil: 'load' }); await page.waitForTimeout(900);
  check('pricing page unchanged: still renders its plan cards', (await page.evaluate(() => document.querySelectorAll('#lpPricingGrid > *').length)) >= 2);
  await ctx.close();

  await browser.close(); server.close();
  console.log('\n' + (pass + fail) + ' checks run, ' + pass + ' passed, ' + fail + ' failed.');
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); try { server.close(); } catch (_) {} process.exit(1); });
