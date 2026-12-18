/* ════════════════════════════════════════════════════════════════
   Pricing page: the currency selector (js/pricingPlanner.js).
   ("Create Your Own Plan" was removed on 2026-12-18: two plans now.)

   A2. The currency formatting, in Node.
   B.  The /pricing page in a browser: the two plan cards and the
       comparison table converted for display with stubbed exchange rates,
       including a failing rate service; checkout stays in EUR.

   SAFE: static server on :8899 only; the network fence (tests/_fence.js)
   aborts everything else. Exchange rates are answered in the test; no
   Supabase, no Stripe, no backend.
   RUN: node tests/pricing-planner.test.js  (static server on :8899)
   ════════════════════════════════════════════════════════════════ */
const fs = require('fs'), path = require('path'), vm = require('vm');

const BASE_URL = 'http://localhost:8899';
const CHROME_PATH = process.env.TEST_CHROME_PATH || 'C:/Users/Aleck/AppData/Local/ms-playwright/chromium-1228/chrome-win64/chrome.exe';
let pass = 0, fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; console.log('PASS — ' + name); }
  else { fail++; console.log('FAIL — ' + name + (detail !== undefined ? ' | ' + JSON.stringify(detail).slice(0, 400) : '')); }
}

// The real plan configuration, as the page loads it.
const sb = { window: {}, document: { addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; }, getElementById() { return null; } }, console };
sb.window = sb; vm.createContext(sb);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'plans.js'), 'utf8') + '\n;this.__P = { ORIVEN_PERIOD_PLANS, ORIVEN_PRICING };', sb);
const PLANS = sb.__P.ORIVEN_PERIOD_PLANS;
const PP = require('../js/pricingPlanner.js');

const RATES = { EUR: 1, USD: 1.0812, GBP: 0.8412, CHF: 0.9381, CAD: 1.5034, AUD: 1.6521, INR: 90.115, JPY: 163.42, SEK: 11.452, NOK: 11.873, DKK: 7.4589, PLN: 4.2655 };

(async () => {
  console.log('\nA. Plans');
  check('two plans from js/plans.js: Monthly €29 (1,750 credits a month), Annual €245 (15,000)', PLANS.map((p) => p.id + ':' + p.price + ':' + p.credits).join(',') === 'monthly:29:1750,annual:245:15000');
  check('the plan recommender is gone (no recommendPlan export)', typeof PP.recommendPlan === 'undefined' && typeof PP.formatApprox === 'function');

  console.log('\nA2. Currency formatting (display only)');
  const f = (eur, c) => PP.formatApprox(eur, c, RATES);
  check('EUR is never converted: €29, €23.83', PP.formatEur(29) === '€29' && PP.formatEur(23.83) === '€23.83' && f(29, 'EUR') === '€29');
  check('USD: ≈ $31 for €29', f(29, 'USD') === '≈ $31', f(29, 'USD'));
  check('GBP: ≈ £24', f(29, 'GBP') === '≈ £24', f(29, 'GBP'));
  check('CHF: ≈ CHF 27 (code with a space)', f(29, 'CHF') === '≈ CHF 27', f(29, 'CHF'));
  check('CAD / AUD: C$ and A$', f(29, 'CAD') === '≈ C$44' && f(29, 'AUD') === '≈ A$48', [f(29, 'CAD'), f(29, 'AUD')]);
  check('INR: Indian digit grouping (≈ ₹22,078 for €245)', f(245, 'INR') === '≈ ₹22,078', f(245, 'INR'));
  check('JPY: no decimals, grouped (≈ ¥40,038 for €245)', f(245, 'JPY') === '≈ ¥40,038', f(245, 'JPY'));
  const sek = f(245, 'SEK'), pln = f(245, 'PLN');
  check("SEK / NOK / DKK / PLN: symbol after the number, each country's grouping (Polish leaves 4 digits ungrouped, Danish uses a dot)", /^≈ 2\s806 kr$/.test(sek) && pln === '≈ 1045 zł' && /^≈ 2\s909 kr$/.test(f(245, 'NOK')) && f(245, 'DKK') === '≈ 1.827 kr', [sek, pln, f(245, 'NOK'), f(245, 'DKK')]);
  check('all 12 required currencies are offered, EUR first', PP.ORV_CURRENCIES.map((c) => c.code).join(',') === 'EUR,USD,GBP,CHF,CAD,AUD,INR,JPY,SEK,NOK,DKK,PLN');
  check('a missing rate falls back to the EUR price, never a wrong number', PP.formatApprox(29, 'USD', { EUR: 1 }) === '€29' && PP.formatApprox(29, 'USD', null) === '€29');

  console.log('\nB. The /pricing page');
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (_) { console.log('SKIPPED B — playwright not installed'); return done(); }
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
  const fence = require('./_fence').fenceBrowser(browser, BASE_URL);
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let rateCalls = 0, rateMode = 'ok';
  const apiCalls = [];
  page.on('request', (q) => { if (/localhost:5500|onrender\.com/.test(q.url())) apiCalls.push(q.url()); });
  await page.route(/\/api\/exchange-rates$/, (route) => {
    rateCalls++;
    if (rateMode === 'fail') return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'unavailable', code: 'RATES_UNAVAILABLE', base: 'EUR' }) });
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ base: 'EUR', date: '2026-11-04', rates: RATES, stale: false }) });
  });
  await page.goto(BASE_URL + '/pricing.html', { waitUntil: 'networkidle' });
  await page.evaluate(() => { try { localStorage.clear(); } catch (_) {} });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(300);

  const cards = () => page.$$eval('#lpPricingGrid .ov-pc', (els) => els.map((e) => ({ id: e.dataset.plan, price: e.querySelector('.ov-pc-price-num').textContent, credits: e.querySelector('.ov-pc-credits').textContent, dur: e.querySelector('.ov-pc-duration').textContent, href: e.querySelector('.ov-pc-btn').getAttribute('href') })));
  const before = await cards();
  check('the two plan cards: EUR prices (Monthly’s €1 first 14 days), credits, links', JSON.stringify(before.map((c) => [c.id, c.price, c.credits, c.href])) === JSON.stringify([
    ['monthly', '€1', '1.750 credits a month', '/app?plan=monthly'],
    ['annual', '€245', '15.000 credits · 1.250 a month', '/app?plan=annual']]), before);
  check('no "Create Your Own Plan" section on the page', await page.evaluate(() => !document.getElementById('orvPlanner') && !document.getElementById('create-your-plan')));

  // Currency selector.
  check('compact selector: "Currency" with all 12 currencies, EUR selected, the EUR note shown', await page.evaluate(() => {
    const s = document.getElementById('orvCurSelect');
    return s && s.options.length === 12 && s.value === 'EUR' && /Prices in other currencies are estimates\. All payments are processed in EUR\./.test(document.getElementById('orvCurNote').textContent);
  }));
  const pick = async (code) => { await page.selectOption('#orvCurSelect', code); await page.waitForTimeout(200); };
  await pick('USD');
  let c = await cards();
  check('USD: both card prices converted approximately (≈ $1 and ≈ $265)', c.map((x) => x.price).join('|') === '≈ $1|≈ $265', c.map((x) => x.price));
  check('…credits and durations unchanged; card links still /app?plan=<id> (no amount, no currency)', c.map((x) => x.credits).join('|') === before.map((x) => x.credits).join('|') && c.every((x, i) => x.href === before[i].href));
  check('…the comparison table is converted as well', await page.evaluate(() => Array.from(document.querySelectorAll('.ov-pd-table [data-eur]')).map((e) => e.textContent).join('|') === '≈ $31|≈ $265'));
  check('…with the source and date of the rates in the note', await page.evaluate(() => /European Central Bank, 2026-11-04/.test(document.getElementById('orvCurNote').textContent)));
  for (const code of ['GBP', 'CHF', 'CAD', 'AUD', 'INR', 'JPY', 'SEK', 'NOK', 'DKK', 'PLN']) await pick(code);
  check('switching through all 12 currencies used one rate request (cached)', rateCalls === 1, rateCalls);
  check('PLN: ≈ 1045 zł for Annual', (await cards())[1].price === '≈ 1045 zł', (await cards())[1].price);
  await pick('EUR');
  c = await cards();
  check('back to EUR restores the original prices exactly', JSON.stringify(c) === JSON.stringify(before), c);
  check('…and the comparison table', await page.evaluate(() => Array.from(document.querySelectorAll('.ov-pd-table [data-eur]')).map((e) => e.textContent).join('|') === '€29|€245'));

  await pick('GBP');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  check('the chosen currency is remembered on the next visit, without a new rate request (browser cache)', (await page.$eval('#orvCurSelect', (s) => s.value)) === 'GBP' && (await cards())[1].price === '≈ £206' && rateCalls === 1, rateCalls);

  // The rate service fails: EUR, with a clear message.
  await page.evaluate(() => { localStorage.removeItem('orv_fx_rates_v1'); localStorage.removeItem('orv_display_currency'); });
  await page.reload({ waitUntil: 'networkidle' });
  rateMode = 'fail';
  await pick('USD');
  await page.waitForTimeout(200);
  const failed = await page.evaluate(() => ({ sel: document.getElementById('orvCurSelect').value, msg: document.getElementById('orvCurMsg').textContent, price: document.querySelector('#lpPricingGrid .ov-pc-price-num').textContent }));
  check('exchange rates unavailable → stays in EUR, says why, prices untouched', failed.sel === 'EUR' && /unavailable right now, so prices are shown in EUR/.test(failed.msg) && failed.price === '€1', failed);
  check('no page errors', errors.length === 0, errors);
  // /api/t is the site's existing page-view beacon (js/site-analytics.js), blocked by the fence.
  check('nothing left the browser (the existing page-view beacon and the consent-gated HeyCatch import were blocked; rates were answered in the test)', fence.blocked.filter((u) => !/\/api\/t$|esm\.sh\/@heycatch\/sdk@/.test(u)).length === 0, fence.blocked);
  await browser.close();
  done();

  function done() { console.log(`\n${pass + fail} checks run, ${pass} passed, ${fail} failed.`); process.exit(fail ? 1 : 0); }
})().catch((e) => { console.error(e); process.exit(1); });
