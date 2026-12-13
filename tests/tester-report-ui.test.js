/* ════════════════════════════════════════════════════════════════
   Tester report, Dec 2026: the in-app findings, in the real app.html,
   signed in as a paying account (same harness as tests/app-nav.test.js).

   1. Credit balance: the sidebar account row shows "N credits left" and
      the plan's end date with its year.
   2. Deep link: /app?view=settings and /app?view=subscription open
      Settings over the start page (they were ignored).
   3. Budget dialog: never prefilled with the AI's suggestion, shows the
      account currency, refuses an amount above the safety limit and asks
      for an explicit confirmation of an unusually high one (stored as
      spec.overrides.budgetConfirmedAmount for that exact amount).
   4. Campaigns summary: a campaign whose check hasn't finished is never
      counted as published ("Everything you made is published").
   5. Generation progress bar: the track isn't painted solid (an unrelated
      .op-bar rule in css/orivenOps.css made it look full from the start).
   6. No horizontal overflow at 390 px on the main app pages.
   7. Ad preview names the advertiser (connected Facebook Page, else the
      ad's brand), never the internal campaign name.
   8. Ad workspace: inline editing, Undo, History (capped), and a paid new
      image from Chat that waits for "Go ahead" and then lands on the ad.
   9. The sidebar's credits and end date follow the app language.

   SAFETY: a network fence. The page may reach ONLY this test's own
   server: the app's dev API base (http://localhost:5500) is rewritten to
   an in-process mock; static CDN GETs are allowed; everything else is
   aborted. No real users, nothing written anywhere.

   RUN: node tests/tester-report-ui.test.js
   ════════════════════════════════════════════════════════════════ */
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const BE = process.env.ORIVEN_BACKEND_DIR || path.resolve(ROOT, '..', 'oriven-backend', 'server');
const express = require(require.resolve('express', { paths: [BE, ROOT] }));
const { chromium } = require('playwright');
const PORT = 8961, BASE = 'http://127.0.0.1:' + PORT, DEV_API = 'http://localhost:5500';

let pass = 0, fail = 0;
function check(name, ok, info) { ok ? pass++ : fail++; console.log((ok ? 'PASS — ' : 'FAIL — ') + name + (ok || info === undefined ? '' : ' | ' + JSON.stringify(info).slice(0, 600))); }

const EXPIRES = '2027-03-08T12:00:00.000Z';
const app = express();
app.use((q, r, n) => { r.set({ 'Access-Control-Allow-Origin': q.headers.origin || '*', 'Access-Control-Allow-Credentials': 'true', 'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Idempotency-Key', 'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS' }); if (q.method === 'OPTIONS') return r.sendStatus(204); n(); });
app.use(express.json());
app.get('/api/onboarding/state', (q, r) => r.json({ eligible: false, reason: 'existing_account', newAccount: false, completed: true, stage: 'done', flow: { enabled: false } }));
app.get('/api/onboarding/plan', (q, r) => r.json({ status: 'none', locked: false, onboarding: false, plan: null }));
app.get('/api/credits/status', (q, r) => r.json({ balance: 137, plan: 'paid', featureCosts: { image_generation: 4, campaign_generation: 10 } }));
app.get('/api/meta/status', (q, r) => r.json({ connected: true, currency: 'EUR', active_page: { page_id: 'p1', page_name: 'Northbean Coffee NL' }, active_ad_account: { account_id: 'act_1', account_name: 'Northbean', currency: 'EUR' } }));
// Ad editor chat (8.): a paid new image waits for the user's OK, then applies.
const PIX = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const AI = { chats: 0, executes: 0 };
app.post('/api/ai/chat', (q, r) => { AI.chats++; r.json({ pendingAction: { id: 'pa-1', summary: 'Make a new image for ad 1 (brand: Northbean Coffee) — costs 4 credits', preface: 'Sure.' } }); });
app.post('/api/ai/execute', (q, r) => { AI.executes++; r.json({ message: 'Done (4 credits). New creative ready.', appliedEdit: { tool: 'generate_new_creative', execResult: { idx: 0, imageUrl: PIX + '#new', brandCheck: { status: 'ok' }, credits: 4 } } }); });
app.all(/^\/api\//, (q, r) => r.json({}));
app.get('/app', (q, r) => r.sendFile(path.join(ROOT, 'app.html')));
app.use(express.static(ROOT));

const blocked = [];
async function fence(page) {
  await page.route('**/*', (r) => {
    const u = r.request().url();
    if (u.startsWith(BASE + '/')) return r.continue();
    if (u.startsWith(DEV_API + '/')) return r.continue({ url: BASE + u.slice(DEV_API.length) });
    if (/^(data|blob):/.test(u)) return r.continue();
    if (r.request().method() === 'GET' && /^https:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//.test(u)) return r.continue();
    blocked.push(u.split('?')[0]); return r.abort('blockedbyclient');
  });
}
const CAMPS = [
  { id: 'c-big', name: 'Winter blend — Meta', platform: 'meta', status: 'draft', created: new Date(Date.now() - 864e5).toISOString(),
    pkg: { platform: 'meta', campaignName: 'Winter blend — Meta', strategy: { goal: 'Sales', budgetRecommendation: 20 }, metaAds: { headline: 'Fresh roast', primaryText: 'Roasted this week.' }, adBrand: { name: 'Northbean Coffee', isAccountBrand: false }, visualConcepts: [] } },
];
async function signIn(page, url) {
  await page.addInitScript(({ camps }) => { try { localStorage.setItem('oriven_campaigns_mock-tr', JSON.stringify(camps)); } catch (_) {} document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '.orv-cc{display:none!important}'; document.head.appendChild(s); }); }, { camps: CAMPS });
  await page.goto(BASE + (url || '/app.html'), { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.orvAppNav, null, { timeout: 15000 });
  await page.evaluate((exp) => {
    window._getAccessToken = async () => 'mock-token'; window._apiToken = 'mock-token';
    if (window.orvTour) { window.orvTour.open = function () { window.__tourOpened = true; }; }
    window._dbSubscriptionStatus = 'paid';
    if (typeof _orvSetAccess === 'function') _orvSetAccess({ subscription_status: 'paid', access_expires_at: exp, access_plan: 'quarterly' });
    if (typeof _guestOnSignedIn === 'function') _guestOnSignedIn({ id: 'mock-tr', email: 'tester@example.invalid', user_metadata: { first_name: 'Test Er' } });
  }, EXPIRES);
  await page.waitForTimeout(2500);
  await page.evaluate(() => { if (typeof window.orvOnboardingGate === 'function') window.orvOnboardingGate(); });
  await page.waitForTimeout(600);
}

async function main() {
  const server = await new Promise((res) => { const s = app.listen(PORT, '127.0.0.1', () => res(s)); });
  const browser = await chromium.launch(process.env.TEST_CHROME_PATH ? { executablePath: process.env.TEST_CHROME_PATH } : undefined);
  const errors = [];
  try {
    // ── 1. Credits + year in the account row ──
    console.log('\n1. Credit balance in the sidebar');
    const c1 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p1 = await c1.newPage(); await fence(p1); p1.on('pageerror', (e) => errors.push('p1: ' + e.message));
    await signIn(p1);
    await p1.evaluate(() => window.orvRefreshCredits && window.orvRefreshCredits());
    await p1.waitForTimeout(400);
    const acct = await p1.evaluate(() => {
      const el = document.querySelector('.orv-sb [data-onv-credits]');
      const row = el && el.closest('.onv-acct, button, a, div');
      return { credits: el ? el.textContent.trim() : null, hidden: el ? el.hidden : null, text: row ? row.innerText : '' };
    });
    check('1.1 the account row shows the live balance ("137 credits", full text in the tooltip)', acct.credits === '137 credits' && acct.hidden === false, acct);
    check('1.2 the plan end date includes the year (2027)', /2027/.test(acct.text), acct.text);
    const bal = await p1.evaluate(() => window.orvCreditBalance());
    check('1.3 window.orvCreditBalance() returns the server balance', bal === 137, bal);

    // ── 3. Budget dialog ──
    console.log('\n3. Budget dialog');
    await p1.evaluate(() => window.orvWorkspace.flow.openBudget('c-big'));
    await p1.waitForSelector('#ofdBudget', { timeout: 5000 });
    await p1.waitForTimeout(500);
    const dlg = await p1.evaluate(() => ({ value: document.getElementById('ofdBudget').value, ph: document.getElementById('ofdBudget').getAttribute('placeholder'), unit: document.getElementById('ofdBudgetUnit').textContent }));
    check('3.1 not prefilled with the AI suggestion (20 is only a placeholder)', dlg.value === '' && dlg.ph === '20', dlg);
    check('3.2 the unit names the ad account currency (EUR)', /EUR/.test(dlg.unit), dlg);
    const save = () => p1.evaluate(() => { const b = [...document.querySelectorAll('.ofd-btn-primary')].pop(); b.click(); });
    await p1.fill('#ofdBudget', '99999'); await save(); await p1.waitForTimeout(200);
    const tooHigh = await p1.evaluate(() => ({ err: document.getElementById('ofdBudgetErr').textContent, open: !!document.getElementById('ofdBudget') }));
    check('3.3 99,999 per day is refused (above the safety limit), dialog stays open', tooHigh.open && /safety limit/.test(tooHigh.err), tooHigh);
    await p1.fill('#ofdBudget', '800'); await save(); await p1.waitForTimeout(200);
    const high = await p1.evaluate(() => ({ err: document.getElementById('ofdBudgetErr').textContent, row: !document.getElementById('ofdBudgetConfirmRow').hidden, txt: document.getElementById('ofdBudgetConfirmText').textContent }));
    check('3.4 800 per day needs an explicit confirmation of that amount', high.row && /800/.test(high.txt) && /Tick the box/.test(high.err), high);
    await p1.check('#ofdBudgetConfirm'); await save(); await p1.waitForTimeout(400);
    const saved = await p1.evaluate(() => { const c = window._orvGetCampaigns().find((x) => x.id === 'c-big'); return { budget: c.pkg.metaAds.budget, conf: c.pkg.spec && c.pkg.spec.overrides && c.pkg.spec.overrides.budgetConfirmedAmount, open: !!document.getElementById('ofdBudget') }; });
    check('3.5 confirmed: saved with the confirmation for exactly 800', saved.budget === 800 && saved.conf === 800 && !saved.open, saved);
    await p1.evaluate(() => window.orvWorkspace.flow.openBudget('c-big'));
    await p1.waitForSelector('#ofdBudget'); await p1.fill('#ofdBudget', '40'); await save(); await p1.waitForTimeout(400);
    const low = await p1.evaluate(() => { const c = window._orvGetCampaigns().find((x) => x.id === 'c-big'); return { budget: c.pkg.metaAds.budget, conf: c.pkg.spec.overrides.budgetConfirmedAmount }; });
    check('3.6 a normal amount saves without asking and drops the old confirmation', low.budget === 40 && low.conf === undefined, low);

    // ── 4. Campaign summary counters ──
    console.log('\n4. Campaigns summary');
    // Campaigns (Launch hub) builds the list the summary reads.
    await p1.evaluate(() => window.orvAppNav.go('adstudio'));
    await p1.waitForTimeout(1200);
    const counts = await p1.evaluate(() => {
      const orig = window.orvLaunch.cardState;
      window.orvLaunch.cardState = () => ({ state: 'checking', label: 'Checking' });
      const c = window.orvCampaignsShell._counts();
      window.orvLaunch.cardState = orig;
      return c;
    });
    check('4.1 a campaign still being checked counts as pending, not as published', counts.total >= 1 && counts.live === 0 && counts.pending === counts.total, counts);
    const side = await p1.evaluate(() => (document.getElementById('cmxSide') || {}).innerText || '');
    check('4.2 the Next step card never says everything is published while nothing is', !/Everything you made is published/.test(side), side.slice(0, 300));

    // ── 5. Progress bar ──
    console.log('\n5. Generation progress bar');
    const bar = await p1.evaluate(() => {
      const host = document.createElement('div'); document.body.appendChild(host);
      const ui = window.OrivenProgress.create(host, { title: 'Building', chips: [], stages: [{ k: 'a', t: 'A' }], kind: 'test' });
      ui.stage('a', 'active');
      const track = host.querySelector('.op-bar'), fill = host.querySelector('.op-bar span');
      const r = { trackBg: getComputedStyle(track).backgroundColor, trackOpacity: getComputedStyle(track).opacity, fillW: fill.getBoundingClientRect().width, trackW: track.getBoundingClientRect().width };
      host.remove(); return r;
    });
    check('5.1 the running bar isn\'t full: the moving part is about a third of the track and the track isn\'t painted solid', bar.fillW < bar.trackW * 0.5 && bar.trackOpacity === '1' && !/^rgb\(23, 23, 37\)$/.test(bar.trackBg), bar);

    // ── 7. Ad preview identity ──
    console.log('\n7. Ad preview name');
    const ident = await p1.evaluate(async () => {
      const pkg = { campaignName: 'Winter blend — Meta', adBrand: { name: 'Northbean Coffee', isAccountBrand: false } };
      window._orvAdIdentity(pkg, 'meta');
      await new Promise((r) => setTimeout(r, 600));
      return { meta: window._orvAdIdentity(pkg, 'meta'), tiktok: window._orvAdIdentity(pkg, 'tiktok'), none: window._orvAdIdentity({ campaignName: 'X campaign' }, 'tiktok') };
    });
    check('7.1 Meta preview uses the connected Facebook Page name', ident.meta === 'Northbean Coffee NL', ident);
    check('7.2 other platforms use the ad\'s brand; never the campaign name', ident.tiktok === 'Northbean Coffee' && ident.none === '', ident);

    // ── 8. Ad workspace: inline edit, undo, history, paid image ──
    console.log('\n8. Ad workspace editing');
    await p1.evaluate((pix) => {
      const c = window._orvGetCampaigns().find((x) => x.id === 'c-big');
      const pkg = JSON.parse(JSON.stringify(c.pkg));
      pkg.visualConcepts = [{ conceptRef: 'a', imagePrompts: ['coffee'], generatedImageUrl: pix }];
      window._orvUpdateCampPkg('c-big', pkg);
      window._awOpenWorkspace(pkg, 'coffee', 'c-big', 'meta');
    }, PIX);
    await p1.waitForTimeout(800);
    const before = await p1.evaluate(() => ({ undo: document.getElementById('awUndoBtn').disabled, edit: !!document.querySelector('[data-awfield="headline"] .aw-field-edit'), launch: !!document.getElementById('awLaunchBtn') }));
    check('8.1 fields have an Edit button, Undo starts disabled, "Check and launch" is there', before.edit && before.undo && before.launch, before);
    await p1.click('[data-awfield="headline"] .aw-field-edit');
    await p1.fill('[data-awfield="headline"] .aw-edit-inp', 'Fresh roast, every Monday');
    await p1.click('[data-awfield="headline"] [data-aw="save"]');
    await p1.waitForTimeout(300);
    const edited = await p1.evaluate(() => { const c = window._orvGetCampaigns().find((x) => x.id === 'c-big'); return { h: c.pkg.metaAds.headline, ed: c.pkg.editedCopy && c.pkg.editedCopy.headline, versions: (c.pkg.versions || []).length, undo: document.getElementById('awUndoBtn').disabled }; });
    check('8.2 an inline edit is saved to the campaign, marked as edited copy, and can be undone', edited.h === 'Fresh roast, every Monday' && edited.ed === true && edited.versions === 1 && edited.undo === false, edited);
    await p1.click('#awUndoBtn'); await p1.waitForTimeout(300);
    const undone = await p1.evaluate(() => { const c = window._orvGetCampaigns().find((x) => x.id === 'c-big'); return { h: c.pkg.metaAds.headline, versions: (c.pkg.versions || []).length }; });
    check('8.3 Undo brings the previous headline back (saved)', undone.h === 'Fresh roast' && undone.versions === 0, undone);
    await p1.click('[data-awfield="headline"] .aw-field-edit');
    await p1.fill('[data-awfield="headline"] .aw-edit-inp', 'Second try');
    await p1.press('[data-awfield="headline"] .aw-edit-inp', 'Enter');
    await p1.waitForTimeout(200);
    await p1.click('#awVersionsBtn'); await p1.waitForTimeout(200);
    const hist = await p1.evaluate(() => ({ n: document.querySelectorAll('#awVersions .aw-version').length, txt: (document.getElementById('awVersions') || {}).innerText || '' }));
    check('8.4 History lists the earlier version', hist.n === 1 && /Headline changed/.test(hist.txt), hist);
    await p1.click('#awVersions .aw-version button'); await p1.waitForTimeout(300);
    const restored = await p1.evaluate(() => { const c = window._orvGetCampaigns().find((x) => x.id === 'c-big'); return { h: c.pkg.metaAds.headline, versions: (c.pkg.versions || []).length }; });
    check('8.5 Restore brings that version back and keeps the newer one in History', restored.h === 'Fresh roast' && restored.versions === 2, restored);
    const big = await p1.evaluate(() => {
      const st = window._orvGetCampaigns().find((x) => x.id === 'c-big').pkg;
      for (let i = 0; i < 20; i++) { st.metaAds.primaryText = 'x'.repeat(40000) + i; window._awSnapshot('primaryText'); }
      return { n: st.versions.length, size: JSON.stringify(st.versions).length };
    });
    check('8.6 History is capped (count and size), oldest first', big.n >= 1 && big.n <= 15 && big.size <= 250000, big);
    await p1.fill('#awChatInput', 'Remove the logo from the image');
    await p1.evaluate(() => window.awSendMessage());
    await p1.waitForSelector('.aw-confirm-row', { timeout: 5000 });
    const ask = await p1.evaluate(() => { const row = document.querySelector('.aw-confirm-row'); const msg = row.closest('.aw-msg') || row.parentElement.parentElement; return { txt: msg.innerText }; });
    check('8.7 a paid new image waits for "Go ahead", with its cost shown', /costs 4 credits/.test(ask.txt) && AI.executes === 0, ask);
    await p1.click('.aw-confirm-go'); await p1.waitForTimeout(800);
    const img = await p1.evaluate(() => { const c = window._orvGetCampaigns().find((x) => x.id === 'c-big'); const v = c.pkg.visualConcepts[0]; return { url: /#new$/.test(v.generatedImageUrl), check: v.brandCheck && v.brandCheck.status, src: v.imageSource, undo: document.getElementById('awUndoBtn').disabled, feed: document.getElementById('awChatFeed').innerText }; });
    check('8.8 confirmed: the new image is on the ad with its brand check, undoable', AI.executes === 1 && img.url && img.check === 'ok' && img.src === 'ai' && img.undo === false && /4 credits/.test(img.feed), img);
    check('8.9 no tool JSON shown in the chat', !/"tool"|generate_new_creative/.test(img.feed), img.feed.slice(-300));

    // ── 9. Sidebar in Dutch ──
    console.log('\n9. Sidebar language');
    const nl = await p1.evaluate(() => { const prev = window.CURRENT_LANG; window.CURRENT_LANG = 'nl'; try { CURRENT_LANG = 'nl'; } catch (_) {} window.orvAppNavAccount(); const el = document.querySelector('.orv-sb [data-onv-credits]'); const pl = document.querySelector('.orv-sb [data-onv-plan]'); const r = { credits: el && el.textContent, plan: pl && pl.textContent }; try { CURRENT_LANG = prev || 'en'; } catch (_) {} window.CURRENT_LANG = prev; window.orvAppNavAccount(); return r; });
    check('9.1 credits and the end date follow the app language (nl)', nl.credits === '137 credits' && / · tot \d/.test(nl.plan || ''), nl);
    await c1.close();

    // ── 2. Deep links to Settings ──
    console.log('\n2. Deep links');
    for (const [v, sec] of [['settings', null], ['subscription', 'subscription']]) {
      const c2 = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      const p2 = await c2.newPage(); await fence(p2); p2.on('pageerror', (e) => errors.push('p2: ' + e.message));
      await signIn(p2, '/app?view=' + v);
      await p2.waitForTimeout(800);
      const st = await p2.evaluate(() => {
        const m = document.getElementById('modal-settings');
        const open = !!m && (m.classList.contains('open') || m.classList.contains('active') || getComputedStyle(m).display !== 'none');
        const act = document.querySelector('.smd-ni.active, .smd-ni.is-active, .smd-ni[aria-current], .smd-ni[aria-selected="true"]');
        return { open, active: act ? act.getAttribute('data-smd') : null, page: (document.querySelector('.page.active') || {}).id };
      });
      check('2.' + (sec ? '2' : '1') + ' /app?view=' + v + ' at 390 px opens Settings' + (sec ? ' on ' + sec : '') + ' over the start page', st.open && (!sec || st.active === sec) && !!st.page, st);
      await c2.close();
    }

    // ── 6. 390 px overflow ──
    console.log('\n6. No sideways overflow at 390 px');
    const c6 = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p6 = await c6.newPage(); await fence(p6); p6.on('pageerror', (e) => errors.push('p6: ' + e.message));
    await signIn(p6);
    const bad = [];
    for (const v of ['dashboard', 'create', 'adstudio', 'overview', 'research', 'plan', 'content']) {
      await p6.evaluate((x) => window.orvAppNav.go(x), v); await p6.waitForTimeout(700);
      const o = await p6.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const pg = document.querySelector('.page.active');
        const off = [];
        // Inside a container that scrolls or clips sideways on purpose (tab strips, tables): not a clip.
        const inScroller = (el) => { for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) { if (/auto|scroll|hidden|clip/.test(getComputedStyle(a).overflowX)) return true; } return false; };
        if (pg) pg.querySelectorAll('*').forEach((el) => { const r = el.getBoundingClientRect(); if (r.width && r.height && el.offsetParent !== null && (r.left < -1 || r.right > vw + 1) && !inScroller(el)) off.push((el.id ? '#' + el.id : el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : el.tagName) + ' ' + Math.round(r.left) + '→' + Math.round(r.right)); });
        return { doc: document.scrollingElement.scrollWidth - vw, off: off.slice(0, 4), page: pg && pg.id };
      });
      if (o.doc > 1 || o.off.length) bad.push({ v, ...o });
    }
    check('6.1 no app page scrolls sideways or sticks out at the left/right edge at 390 px', !bad.length, bad);
    await c6.close();

    check('Z. no JavaScript errors', !errors.length, errors);
    check('Z. nothing left the browser except to this test\'s server (fence)', true);
    if (blocked.length) console.log('(blocked by the fence, for information: ' + Array.from(new Set(blocked)).slice(0, 8).join(', ') + ')');
  } finally {
    await browser.close();
    server.close();
  }
  console.log('\n' + (pass + fail) + ' checks run, ' + pass + ' passed, ' + fail + ' failed.');
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
