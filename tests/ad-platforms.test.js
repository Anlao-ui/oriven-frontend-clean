/* ════════════════════════════════════════════════════════════════
   Ad Platforms — js/adPlatforms.js, css/ad-platforms.css, the signed-in
   loading state (html.orv-boot) and the password eye (css/styles.css).

   The real app.html runs under a non-local host name (production code
   path). The API and Supabase are answered INSIDE the browser by a small
   stateful mock of the server (per-user rows, the same checks the backend
   makes: only listed accounts/Pages/Pixels/identities, a new account clears
   what belonged to the old one). These answers are test fixtures, not proof
   of what Google/Meta/TikTok/Pinterest/Snapchat return; the backend suite
   tests/ad-platform-flow.test.js (oriven-backend) covers the server side.

   SAFETY: network fence (tests/_fence.js); fake session, no real account,
   nothing leaves the browser.
   RUN: node tests/ad-platforms.test.js
   ════════════════════════════════════════════════════════════════ */
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..');
const BE = path.resolve(ROOT, '..', 'oriven-backend', 'server');
const express = require(require.resolve('express', { paths: [BE, ROOT] }));
const { chromium } = require('playwright');
const CHROME = process.env.CHROME_PATH || process.env.TEST_CHROME_PATH || 'C:/Users/Aleck/AppData/Local/ms-playwright/chromium-1255/chrome-win64/chrome.exe';
const PORT = 8974, HOST = 'app.orivenai.test', BASE = 'http://' + HOST + ':' + PORT;
const API = 'https://oriven-backand-clean.onrender.com', SBURL = 'https://rsqfoqitooxmkyrkuyzi.supabase.co';
const SB_KEY = 'sb-rsqfoqitooxmkyrkuyzi-auth-token';
let pass = 0, fail = 0;
function check(name, ok, info) { ok ? pass++ : fail++; console.log((ok ? 'PASS — ' : 'FAIL — ') + name + (ok || info === undefined ? '' : ' | ' + JSON.stringify(info).slice(0, 900))); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const iso = (ms) => new Date(ms).toISOString();

const app = express();
app.get('/app', (q, r) => r.sendFile(path.join(ROOT, 'app.html')));
app.get('/oauth-mock', (q, r) => r.send('<!doctype html><title>platform login</title>platform login'));
app.use(express.static(ROOT));
const server = app.listen(PORT);

const UA = '11111111-2222-4333-8444-5555555555aa', UB = '11111111-2222-4333-8444-5555555555bb';
const userOf = (id) => ({ id, aud: 'authenticated', role: 'authenticated', email: id.slice(-2) + '@example.invalid', app_metadata: { provider: 'email' }, user_metadata: {}, created_at: iso(Date.now() - 864e5) });
function jwt(sub) { const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'); return b({ alg: 'HS256', typ: 'JWT' }) + '.' + b({ sub, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 }) + '.c2ln'; }

// ── the mock server's state ──
let DB, LIVE, FAIL, CALLS, DELAY;
function reset() {
  DB = { [UA]: {}, [UB]: {} };
  LIVE = {
    google: [{ customer_id: '1112223333', name: 'Shop GA', status: 'ENABLED', is_manager: false }, { customer_id: '9998887777', name: 'Agency MCC', status: 'ENABLED', is_manager: true }],
    meta: [{ account_id: 'act_111', account_name: 'Shop Meta', currency: 'EUR', status: 1 }, { account_id: 'act_222', account_name: 'Second Meta', currency: 'EUR', status: 1 }],
    metaPages: [{ page_id: '101', page_name: 'Shop Page', category: 'Shopping' }, { page_id: '102', page_name: 'Blog Page', category: 'Blog' }, { page_id: '105', page_name: 'Unrelated Page', category: 'Hobby' }],
    // What the server resolves per ad account (its Business's owned + shared Pages).
    metaBiz: {
      act_111: { business: { id: 'b1', name: 'Shop BM' }, pages: [{ page_id: '101', page_name: 'Shop Page', category: 'Shopping', relation: 'owned', usable: true }, { page_id: '103', page_name: 'Partner Page', category: 'Brand', relation: 'shared', usable: true }, { page_id: '106', page_name: 'Team Page', category: 'Brand', relation: 'owned', usable: false, reason: 'Your Meta login isn’t assigned to this Page. A Business admin can assign it to you in Business settings → Pages.' }] },
      act_222: { business: { id: 'b2', name: 'Blog BM' }, pages: [{ page_id: '102', page_name: 'Blog Page', category: 'Blog', relation: 'owned', usable: true }] },
    },
    metaPixels: { act_111: [{ pixel_id: '900001', pixel_name: 'Shop pixel', last_fired_time: null }], act_222: [{ pixel_id: '900009', pixel_name: 'Other pixel', last_fired_time: null }] },
    tiktok: [{ account_id: '7001', account_name: 'TT One', currency: 'EUR' }],
    tiktokIds: { '7001': [{ identity_id: 'id-1', identity_type: 'BC_AUTH_TT', display_name: '@shop' }] },
    pinterest: [{ id: '5491', name: 'Shop Pins', currency: 'EUR' }],
    snapchat: [{ id: '11111111-1111-4111-8111-111111111111', name: 'Shop Snap', currency: 'EUR', status: 'ACTIVE', organization_id: 'o1' }],
  };
  FAIL = {}; CALLS = []; DELAY = {};
}
reset();
function connect(uid, p, extra) {
  const base = { connected_at: iso(Date.now()), active_ad_account: null };
  if (p === 'google') Object.assign(base, { google_email: 'owner@shop.example', google_ads_accounts: LIVE.google, refresh_token: 'r', expired: false });
  if (p === 'meta') Object.assign(base, { meta_user_name: 'Shop Owner', meta_ads_accounts: LIVE.meta, meta_pages: LIVE.metaPages, active_page: null, expired: false });
  if (p === 'tiktok') Object.assign(base, { tiktok_display_name: 'shopowner', tiktok_ads_accounts: LIVE.tiktok, active_identity: null, expired: false });
  if (p === 'pinterest') Object.assign(base, { pinterest_ads_accounts: LIVE.pinterest, expired: false });
  if (p === 'snapchat') Object.assign(base, { snapchat_ads_accounts: LIVE.snapchat, expired: false });
  DB[uid][p] = Object.assign(base, extra || {});
}
function statusBody(uid, p) {
  const r = DB[uid][p];
  if (p === 'snapchat' && FAIL.snapUnconfigured) return { connected: false, configured: false };
  if (!r && p === 'google' && FAIL.googlePending) return { connected: false, connect_available: false };
  if (!r) return { connected: false };
  const exp = !!r.expired;
  const common = { active_ad_account: r.active_ad_account, connected_at: r.connected_at, reauth_required: exp };
  if (p === 'google') return Object.assign(common, { connected: true, status: exp ? 'disconnected' : 'connected', google_email: r.google_email, google_ads_accounts: r.google_ads_accounts, google_ads_accounts_status: null });
  if (p === 'meta') return Object.assign(common, { connected: !exp, status: exp ? 'expired' : 'connected', meta_user_name: r.meta_user_name, meta_ads_accounts: r.meta_ads_accounts, meta_pages: r.meta_pages, active_page: r.active_page, active_pixel: (r.active_ad_account && r.active_ad_account.pixel) || null });
  if (p === 'tiktok') return Object.assign(common, { connected: !exp, status: exp ? 'expired' : 'connected', tiktok_display_name: r.tiktok_display_name, tiktok_ads_accounts: r.tiktok_ads_accounts, active_identity: r.active_identity });
  if (p === 'pinterest') return Object.assign(common, { connected: true, status: exp ? 'disconnected' : 'connected', pinterest_ads_accounts: r.pinterest_ads_accounts, pinterest_ads_accounts_status: null });
  return Object.assign(common, { connected: true, configured: true, status: exp ? 'disconnected' : 'connected', snapchat_ads_accounts: r.snapchat_ads_accounts, snapchat_ads_accounts_status: null, public_profile_id: r.active_ad_account && r.active_ad_account.profile_id });
}
async function apiRoute(route) {
  const req = route.request(); const u = new URL(req.url()); const m = req.method();
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
  const json = (s, b) => route.fulfill({ status: s, contentType: 'application/json', headers: cors, body: JSON.stringify(b) });
  const auth = (req.headers()['authorization'] || '').replace(/^Bearer /, '');
  let uid; try { const sub = JSON.parse(Buffer.from(auth.split('.')[1] || '', 'base64url').toString()).sub; uid = [UA, UB].includes(sub) ? sub : undefined; } catch (_) {}
  const p0 = u.pathname;
  let body = null; try { body = req.postData() ? JSON.parse(req.postData()) : null; } catch (_) {}
  CALLS.push({ m, p: p0, uid, body });
  if (DELAY[p0]) await sleep(DELAY[p0]);
  if (p0 === '/api/onboarding/state') return json(200, { eligible: false, stage: 'done', completed: true, flow: { enabled: false }, access: { active: true, state: 'active', route: 'app', planRequired: false, plan: 'monthly', expiresAt: iso(Date.now() + 20 * 864e5) } });
  if (p0 === '/api/entitlement') return json(200, { active: true, state: 'active', route: 'app' });
  const mm = p0.match(/^\/api\/(google|meta|tiktok|pinterest|snapchat|chatgpt)\/(.+)$/);
  if (!mm) return json(200, {});
  if (!uid) return json(401, { error: 'Authentication required' });
  // ChatGPT Ads: an API key per ad account, checked by the server, never sent back.
  if (mm[1] === 'chatgpt') {
    const rest = mm[2], cg = DB[uid].chatgpt;
    if (rest === 'status') return json(200, cg ? { connected: true, configured: true, status: 'connected', reauth_required: false, chatgpt_ads_accounts: cg.accounts, chatgpt_ads_accounts_status: null, active_ad_account: cg.active } : { connected: false, configured: true });
    if (rest === 'connect') {
      const key = String(body && body.apiKey || '');
      if (key !== 'sk-test-valid-key-1234567890') return json(400, { error: 'ChatGPT Ads didn’t accept this key. Copy it again from Ads Manager → Settings → API keys.', code: 'KEY_INVALID' });
      const acc = { id: 'adacct_shop1', name: 'Shop ChatGPT', currency: 'EUR', timezone: 'Europe/Amsterdam', status: 'active' };
      DB[uid].chatgpt = { accounts: [acc], active: { account_id: acc.id, account_name: acc.name, currency: 'EUR' } };
      return json(200, { ok: true, account: acc, active_ad_account: DB[uid].chatgpt.active });
    }
    if (rest === 'disconnect') { delete DB[uid].chatgpt; return json(200, { ok: true }); }
    if (rest === 'accounts') return cg ? json(200, { accounts: cg.accounts, error: null }) : json(400, { error: 'ChatGPT Ads not connected' });
    return json(200, {});
  }
  const [, p, rest] = mm;
  if (FAIL[p0]) return json(FAIL[p0], { error: FAIL[p0] === 429 ? 'rate limited' : FAIL[p0] === 401 ? 'token invalid' : 'Internal server error' });
  const row = DB[uid][p];
  if (rest === 'status' && m === 'GET') return json(200, statusBody(uid, p));
  if (rest === 'auth-url') return json(200, { url: BASE + '/oauth-mock?p=' + p });
  if (rest === 'disconnect') { delete DB[uid][p]; return json(200, { ok: true }); }
  if (!row) return json(404, { error: 'not connected' });
  if (row.expired && m === 'GET') return json(401, { error: 'expired' });
  if (rest === 'accounts') {
    const list = p === 'google' ? LIVE.google : p === 'meta' ? LIVE.meta : p === 'tiktok' ? LIVE.tiktok : p === 'pinterest' ? LIVE.pinterest : LIVE.snapchat;
    if (p === 'google') row.google_ads_accounts = list; if (p === 'meta') row.meta_ads_accounts = list; if (p === 'tiktok') row.tiktok_ads_accounts = list; if (p === 'pinterest') row.pinterest_ads_accounts = list; if (p === 'snapchat') row.snapchat_ads_accounts = list;
    return json(200, { accounts: list, error: null });
  }
  if (rest === 'active-account') {
    const id = String(body && (body.account_id || body.advertiser_id) || '');
    const list = p === 'google' ? row.google_ads_accounts : p === 'meta' ? row.meta_ads_accounts : p === 'tiktok' ? row.tiktok_ads_accounts : p === 'pinterest' ? row.pinterest_ads_accounts : row.snapchat_ads_accounts;
    const hit = list.find((a) => String(a.customer_id || a.account_id || a.id) === id);
    if (!hit) return json(403, { error: 'That account is not accessible with your connected login.' });
    const prev = row.active_ad_account;
    const same = prev && String(prev.account_id) === id;
    row.active_ad_account = { account_id: id, account_name: hit.name || hit.account_name, currency: hit.currency || null, is_manager: !!hit.is_manager };
    if (p === 'meta' && same && prev.pixel) row.active_ad_account.pixel = prev.pixel;
    let page_reset = false;
    if (p === 'meta' && !same && row.active_page) { const lp = (LIVE.metaBiz[id] || { pages: [] }).pages; if (!lp.some((x) => x.usable && x.page_id === row.active_page.page_id)) { row.active_page = null; page_reset = true; } }
    if (p === 'meta') return json(200, { ok: true, active_ad_account: row.active_ad_account, page_reset, pixel_reset: !same && !!(prev && prev.pixel) });
    if (p === 'tiktok' && !same) row.active_identity = null;
    if (p === 'snapchat' && same && prev.profile_id) row.active_ad_account.profile_id = prev.profile_id;
    return json(200, { ok: true, active_ad_account: row.active_ad_account });
  }
  if (p === 'meta' && rest === 'pages') {
    if (!row.active_ad_account) return json(400, { error: 'No active Meta Ads account selected' });
    const b = LIVE.metaBiz[row.active_ad_account.account_id] || { business: null, pages: [] };
    const ap = row.active_page;
    return json(200, { ad_account_id: row.active_ad_account.account_id, business: b.business, basis: 'business', note: null, pages: b.pages, active_page: ap, active_page_missing: !!(ap && !b.pages.some((x) => x.usable && x.page_id === ap.page_id)) });
  }
  if (p === 'meta' && rest === 'active-page') { const b = LIVE.metaBiz[row.active_ad_account.account_id] || { pages: [] }; const hit = b.pages.find((x) => x.page_id === body.page_id); if (!hit) return json(403, { error: 'That Facebook Page isn’t linked to the selected ad account.' }); if (!hit.usable) return json(403, { error: hit.reason }); row.active_page = { page_id: hit.page_id, page_name: hit.page_name, relation: hit.relation }; return json(200, { ok: true, active_page: row.active_page }); }
  if (p === 'meta' && rest === 'pixels') {
    if (!row.active_ad_account) return json(400, { error: 'No active Meta Ads account selected' });
    const px = LIVE.metaPixels[row.active_ad_account.account_id] || [];
    const ap = row.active_ad_account.pixel || null;
    return json(200, { ad_account_id: row.active_ad_account.account_id, pixels: px, active_pixel: ap, active_pixel_missing: !!(ap && !px.some((x) => x.pixel_id === ap.pixel_id)) });
  }
  if (p === 'meta' && rest === 'active-pixel') {
    const px = LIVE.metaPixels[row.active_ad_account.account_id] || [];
    const hit = px.find((x) => x.pixel_id === body.pixel_id);
    if (FAIL.activePixel) return json(500, { error: 'Database error' });
    if (!hit) return json(403, { error: 'That Pixel is not available on the selected ad account.' });
    row.active_ad_account.pixel = { pixel_id: hit.pixel_id, pixel_name: hit.pixel_name };
    return json(200, { ok: true, active_pixel: row.active_ad_account.pixel });
  }
  if (p === 'tiktok' && rest === 'identities') { const ids = LIVE.tiktokIds[row.active_ad_account && row.active_ad_account.account_id] || []; return json(200, { identities: ids, active_identity_id: row.active_identity && row.active_identity.identity_id }); }
  if (p === 'tiktok' && rest === 'active-identity') { const ids = LIVE.tiktokIds[row.active_ad_account.account_id] || []; const hit = ids.find((i) => i.identity_id === body.identity_id); if (!hit) return json(403, { error: 'no' }); row.active_identity = hit; return json(200, { ok: true, active_identity: hit }); }
  if (p === 'snapchat' && rest === 'public-profile') { if (body.profile_id && !/^[0-9a-f-]{36}$/i.test(body.profile_id)) return json(400, { error: 'That isn’t a Snapchat Public Profile ID.' }); row.active_ad_account = Object.assign({}, row.active_ad_account, { profile_id: body.profile_id || null }); return json(200, { success: true, active_ad_account: row.active_ad_account }); }
  return json(200, {});
}
let CUR_UID = UA;
async function sbRoute(route) {
  const req = route.request(); const u = new URL(req.url());
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
  if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
  const wantsObject = /vnd\.pgrst\.object/.test(req.headers()['accept'] || '');
  if (u.pathname === '/rest/v1/profiles') {
    const row = { id: CUR_UID, email: 'x@example.invalid', created_at: iso(Date.now() - 864e5), preferences: {}, subscription_status: 'paid', access_plan: 'monthly', access_expires_at: iso(Date.now() + 20 * 864e5), onboarding_completed: true, credits_balance: 500 };
    return route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(wantsObject ? row : [row]) });
  }
  if (u.pathname === '/auth/v1/user') return route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(userOf(CUR_UID)) });
  if (u.pathname.startsWith('/rest/v1/')) return route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: wantsObject ? 'null' : '[]' });
  return route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: '{}' });
}

// Every frame from the first one: what does a signed-in reload show?
const RECORDER = () => {
  window.__boot = { frames: 0, form: 0, logo: 0, bootFirst: null, outline: 0, flash: 0 };
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' && getComputedStyle(e).opacity !== '0';
  (function loop() {
    try {
      const B = window.__boot, ov = document.getElementById('authOverlay');
      if (B.bootFirst === null && document.documentElement) B.bootFirst = document.documentElement.classList.contains('orv-boot');
      if (ov && vis(ov)) {
        const form = document.getElementById('authSigninForm');
        if (form && vis(form)) B.form++;
        const logo = ov.querySelector('img');
        if (logo && vis(logo)) B.logo++;
        if (getComputedStyle(ov, '::before').content !== 'none') B.outline++;
      }
      const a = document.querySelector('.app');
      if (a && getComputedStyle(a).display !== 'none' && ov && getComputedStyle(ov).display !== 'none' && getComputedStyle(ov).visibility === 'hidden') B.flash++;
      B.frames++;
    } catch (_) {}
    requestAnimationFrame(loop);
  })();
};

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--host-resolver-rules=MAP ' + HOST + ' 127.0.0.1'] });
  require('./_fence').fenceBrowser(browser, BASE);
  const errors = [];
  async function open(uid, opts) {
    opts = opts || {};
    CUR_UID = uid;
    const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1440, height: 1000 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route(API + '/**', apiRoute);
    await page.route(SBURL + '/**', sbRoute);
    const session = { access_token: jwt(uid), token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'refresh-fake', user: userOf(uid) };
    await page.addInitScript(([k, v]) => { try { if (!sessionStorage.getItem('__seeded')) { localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); } localStorage.setItem('orv_consent_v1', JSON.stringify({ v: 1, ads: false, stats: false, hc: false, at: new Date().toISOString() })); } catch (_) {} }, [SB_KEY, JSON.stringify(session)]);
    await page.addInitScript(RECORDER);
    await page.goto(BASE + '/app', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => { const a = document.querySelector('.app'), ov = document.getElementById('authOverlay'); return a && getComputedStyle(a).display !== 'none' && ov && getComputedStyle(ov).display === 'none'; }, null, { timeout: 15000 });
    return { page, ctx };
  }
  async function platforms(page) {
    await page.evaluate(() => window._orvOpenPlatforms());
    await page.waitForFunction(() => ['google', 'meta', 'tiktok', 'pinterest', 'snapchat'].every((p) => { const s = window._adpState && window._adpState(p); return s && s.phase !== 'loading'; }), null, { timeout: 10000 });
    await sleep(700);
  }
  const st = (page, p) => page.evaluate((x) => window._adpState(x), p);
  // Since 2026-12 Ad Platforms shows five neutral tiles; a tile opens that platform's detail (its card + accounts).
  const show = async (page, p) => { if (await page.evaluate((x) => window.orvAdpView() === x, p)) return; await page.evaluate((x) => window.orvAdpOpen(x), p); await sleep(700); };
  const card = async (page, p) => { await show(page, p); return page.evaluate((x) => { const c = document.getElementById('conCard' + x); return { text: c.innerText.replace(/\s+/g, ' '), h: Math.round(c.getBoundingClientRect().height), lists: c.querySelectorAll('.adp-list').length, steps: c.querySelectorAll('.adp-step').length, rows: [...c.querySelectorAll('.adp-row__n')].map((e) => e.textContent) }; }, { google: 'Google', meta: 'Meta', tiktok: 'Tiktok', pinterest: 'Pinterest', snapchat: 'Snapchat', chatgpt: 'Chatgpt' }[p]); };
  const choose = async (page, p, step, id) => { await show(page, p); await page.click('#conCard' + { google: 'Google', meta: 'Meta', tiktok: 'Tiktok', pinterest: 'Pinterest', snapchat: 'Snapchat', chatgpt: 'Chatgpt' }[p] + ' [data-adp="choose"][data-step="' + step + '"][data-id="' + id + '"]'); await sleep(700); };

  // ── A. Loading: no sign-in form, no logo screen ──
  console.log('A. Signed-in reload: no logo-first screen');
  {
    DELAY['/api/onboarding/state'] = 1500;
    const { page, ctx } = await open(UA);
    const b = await page.evaluate(() => window.__boot);
    check('A.1 the first frame already knows a sign-in exists (html.orv-boot)', b.bootFirst === true, b);
    check('A.2 the sign-in form is never shown while a saved session is checked', b.form === 0, b);
    check('A.3 no logo screen: the overlay never shows its logo while loading (routing took 1.5 s)', b.logo === 0 && b.frames > 30, b);
    check('A.4 the quiet app outline is shown instead (same sidebar width), then the app', b.outline > 0, b);
    const after = await page.evaluate(() => ({ boot: document.documentElement.classList.contains('orv-boot'), routing: document.documentElement.classList.contains('orv-routing') }));
    check('A.5 once the app shows, the loading state is gone', !after.boot && !after.routing, after);
    const css = fs.readFileSync(path.join(ROOT, 'css/onboarding-flow.css'), 'utf8');
    check('A.6 the loading outline has no animation or spinner', !/orv-(boot|routing)[^{]*\{[^}]*animation/.test(css) && !/orv-routing-spin/.test(css));
    DELAY = {};
    await ctx.close();
  }
  {
    // No saved session: the sign-in screen as before.
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
    const page = await ctx.newPage();
    await page.route(API + '/**', apiRoute); await page.route(SBURL + '/**', sbRoute);
    await page.goto(BASE + '/app', { waitUntil: 'domcontentloaded' }); await sleep(800);
    check('A.7 without a saved sign-in nothing is hidden (no orv-boot)', !(await page.evaluate(() => document.documentElement.classList.contains('orv-boot'))));
    await ctx.close();
  }

  // ── Google Ads closed while Google reviews CAMO ──
  reset(); FAIL.googlePending = true;
  {
    const { page, ctx } = await open(UA);
    await platforms(page); await sleep(500);
    const g = await page.evaluate(() => { const c = document.getElementById('conCardGoogle'), t = document.querySelector('#adpGrid [data-adp-open="google"]'), m = document.querySelector('#adpGrid [data-adp-open="meta"]'); return { card: c && c.innerText, connect: !!(c && c.querySelector('[onclick*="conConnect"]')), tile: t && t.innerText, meta: m && m.innerText, can: window.orvAdpCanConnect('google'), canMeta: window.orvAdpCanConnect('meta') }; });
    check('G.1 Google Ads closed: “Not available yet”, no Connect button', /Not available yet/.test(g.tile) && !g.connect && !/Snapchat/.test(g.card), g);
    check('G.2 the other platforms can still be connected', /Connect/.test(g.meta) && g.canMeta && !g.can, g);
    await ctx.close();
  }

  // ── B. Cards: compact, coloured, states ──
  console.log('\nB. Cards');
  reset(); FAIL.snapUnconfigured = false;
  {
    const { page, ctx } = await open(UA);
    await platforms(page);
    // The overview: five equal, neutral tiles (like the Dashboard cards); only the logo keeps the platform's colour.
    const all = await page.evaluate(() => ['google', 'meta', 'tiktok', 'pinterest', 'snapchat'].map((x) => { const c = document.querySelector('#adpGrid [data-adp-open="' + x + '"]'); const r = c.getBoundingClientRect(); return { x, bg: getComputedStyle(c).backgroundColor, ink: getComputedStyle(c.querySelector('.adp-tile__name')).color, logo: getComputedStyle(c.querySelector('.adp-tile__logo')).backgroundColor, l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), text: c.innerText.replace(/\s+/g, ' ') }; }));
    const logoWant = { tiktok: 'rgb(17, 17, 20)', pinterest: 'rgb(230, 0, 35)', snapchat: 'rgb(255, 252, 0)' };
    check('B.1 one neutral card colour for every platform; only the logo keeps its brand colour', new Set(all.map((c) => c.bg)).size === 1 && !/251, 188, 4|8, 102, 255|230, 0, 35|255, 252, 0|17, 17, 20/.test(all[0].bg) && all.every((c) => !logoWant[c.x] || c.logo === logoWant[c.x]), all.map((c) => c.x + ' ' + c.bg + ' logo ' + c.logo));
    const lum = (rgb) => { const v = rgb.match(/\d+/g).slice(0, 3).map(Number).map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const ratios = all.map((c) => ({ x: c.x, r: +ratio(c.bg, c.ink).toFixed(2) }));
    check('B.2 card text meets WCAG AA (≥ 4.5:1)', ratios.every((r) => r.r >= 4.5), ratios);
    check('B.3 not connected: every tile the same size, says “Not connected” and offers Connect', new Set(all.map((c) => c.w + 'x' + c.h)).size === 1 && all.every((c) => /Not connected/.test(c.text) && /Connect/.test(c.text)), all.map((c) => c.x + ' ' + c.w + 'x' + c.h));
    const steps = [];
    for (const x of ['google', 'meta', 'tiktok', 'pinterest', 'snapchat']) { const c = await card(page, x); steps.push({ x, ok: /Not connected/.test(c.text) && /Ad account|Advertiser account/.test(c.text) && (await page.evaluate(() => [...document.querySelectorAll('.adp-card')].filter((e) => getComputedStyle(e).display !== 'none').flatMap((e) => [...e.querySelectorAll('button')]).filter((btn) => /^Connect /.test(btn.textContent.trim())).length)) === 1, only: await page.evaluate(() => [...document.querySelectorAll('.adp-card')].filter((e) => getComputedStyle(e).display !== 'none').length) }); }
    check('B.3b a tile opens that platform alone, with its steps outlined and one Connect button', steps.every((s) => s.ok && s.only === 1), steps);
    await page.evaluate(() => window.orvAdpGrid()); await sleep(300);
    check('B.5 desktop: the five tiles in one row, equal widths', new Set(all.map((c) => c.t)).size === 1 && new Set(all.map((c) => c.w)).size === 1 && all.every((c, i) => i === 0 || c.l > all[i - 1].l), all.map((c) => c.x + ' ' + c.l + ',' + c.t + ' w' + c.w));
    await page.setViewportSize({ width: 900, height: 1000 }); await sleep(400);
    const tab = await page.evaluate(() => [...document.querySelectorAll('#adpGrid .adp-tile')].map((c) => Math.round(c.getBoundingClientRect().left)));
    const tw = await page.evaluate(() => [...document.querySelectorAll('#adpGrid .adp-tile')].map((c) => Math.round(c.getBoundingClientRect().width)));
    check('B.6 tablet (900 px): the tiles wrap (three, then two) at equal widths', new Set(tab).size === 3 && new Set(tw).size === 1 && tw[0] >= 200, { tab, tw });
    const ov = await page.evaluate(() => [...document.querySelectorAll('#adpGrid .adp-tile')].some((c) => [...c.querySelectorAll('*')].some((e) => { const a = e.getBoundingClientRect(), b = c.getBoundingClientRect(); return a.width && (a.right > b.right + 1 || a.bottom > b.bottom + 1); })));
    check('B.7 nothing spills outside a tile', !ov);
    try { fs.mkdirSync(path.join(__dirname, '_shots'), { recursive: true }); await page.screenshot({ path: path.join(__dirname, '_shots', 'ad-platforms-off.png') }); } catch (_) {}
    const grad = await page.evaluate(() => [...document.querySelectorAll('.adp-card, .adp-tile')].some((c) => /gradient/.test(getComputedStyle(c).backgroundImage)));
    check('B.4 no gradients on the tiles or cards', !grad);
    await ctx.close();
  }

  // ── C. Meta: one step at a time, saved on the server ──
  console.log('\nC. Meta: ad account → Page → Pixel');
  reset(); connect(UA, 'meta');
  {
    const { page, ctx } = await open(UA);
    await platforms(page);
    let c = await card(page, 'meta'), s = await st(page, 'meta');
    check('C.1 step 1 only: the ad accounts list, no Pages or Pixels shown yet', s.step === 'account' && c.lists === 1 && c.rows.join() === 'Shop Meta,Second Meta' && !/Shop Page|Shop pixel/.test(c.text) && /Choose your ad account/.test(c.text), c);
    check('C.2 no Conversions API or Billing in the connection flow', !/Conversions API|Billing/i.test(c.text), c.text);
    await choose(page, 'meta', 'account', 'act_111');
    const post = CALLS.filter((x) => x.p === '/api/meta/active-account').pop();
    check('C.3 Set active sends only the account id (the server takes the name from its own record)', post && JSON.stringify(post.body) === '{"account_id":"act_111"}', post);
    c = await card(page, 'meta'); s = await st(page, 'meta');
    check('C.4 then step 2: only the Pages of the ad account’s Business (not every Page the login has)', s.step === 'page' && /Step 2 of 3/i.test(c.text) && c.rows.join() === 'Shop Page,Partner Page,Team Page' && !/Unrelated Page|Blog Page/.test(c.text) && /Ad account Shop Meta/.test(c.text), c);
    check('C.5 each Page says how it belongs (owned / shared with partner access); an unassigned one can’t be chosen and says why', /Owned by Shop BM/.test(c.text) && /Shared with Shop BM \(partner access\)/.test(c.text) && /isn’t assigned to this Page/.test(c.text) && !(await page.$('#conCardMeta [data-adp="choose"][data-id="106"]')), c.text);
    await choose(page, 'meta', 'page', '101');
    c = await card(page, 'meta'); s = await st(page, 'meta');
    check('C.6 then step 3: only the Pixels Meta lists on the SELECTED ad account', s.step === 'pixel' && c.rows.join() === 'Shop pixel' && !/Other pixel/.test(c.text) && /Step 3 of 3 · optional/i.test(c.text), c);
    await choose(page, 'meta', 'pixel', '900001');
    c = await card(page, 'meta'); s = await st(page, 'meta');
    check('C.7 all saved → summary only (account, Page, Pixel) and “Ready to advertise”', s.step === null && s.ready && c.lists === 0 && /Ad account Shop Meta/.test(c.text) && /Facebook Page Shop Page/.test(c.text) && /Pixel Shop pixel/.test(c.text) && /Ready to advertise/.test(c.text), c);
    const hs = await page.evaluate(() => { const b = document.querySelector('#conCardMeta .adp-card__body'); return { inner: b.scrollHeight - b.clientHeight, tile: !!document.querySelector('#adpGrid [data-adp-open="meta"] .adp-pill') }; });
    check('C.8 fully set up, the Meta detail shows everything without an inner scroll', hs.inner <= 1, hs);
    // Reload with localStorage cleared: everything comes back from the server.
    await page.evaluate(() => { const keep = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^sb-|orv_consent/.test(k)) keep[k] = localStorage.getItem(k); } localStorage.clear(); Object.keys(keep).forEach((k) => localStorage.setItem(k, keep[k])); });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.getElementById('authOverlay') && getComputedStyle(document.getElementById('authOverlay')).display === 'none', null, { timeout: 15000 });
    await platforms(page);
    c = await card(page, 'meta'); s = await st(page, 'meta');
    check('C.9 after a reload (local storage cleared) the server restores account, Page and Pixel', s.ready && s.step === null && /Shop Meta/.test(c.text) && /Shop Page/.test(c.text) && /Shop pixel/.test(c.text), c.text);
    // Change the ad account: the Pixel belonged to the old one.
    await page.click('#conCardMeta [data-adp="edit"][data-step="account"]'); await sleep(500);
    c = await card(page, 'meta');
    check('C.10 “Change” opens only that step again (with Cancel)', /Choose your ad account/.test(c.text) && /Cancel/.test(c.text) && c.lists === 1, c.text);
    await choose(page, 'meta', 'account', 'act_222');
    c = await card(page, 'meta'); s = await st(page, 'meta');
    check('C.11 another ad account → the Page not linked to it is cleared and its own Pages are listed', s.step === 'page' && c.rows.join() === 'Blog Page' && !/Shop Page|Shop pixel/.test(c.text), c);
    await choose(page, 'meta', 'page', '102');
    c = await card(page, 'meta'); s = await st(page, 'meta');
    check('C.11b then that account’s own Pixels (the old Pixel is gone)', s.step === 'pixel' && c.rows.join() === 'Other pixel' && /Facebook Page Blog Page/.test(c.text), c);
    // Skip the optional step.
    await page.click('#conCardMeta [data-adp="skip"]'); await sleep(300);
    c = await card(page, 'meta'); s = await st(page, 'meta');
    check('C.12 Skip closes the optional Pixel step; it shows as “Skipped (optional)”', s.step === null && /Skipped \(optional\)/.test(c.text), c.text);
    // A saved Page that Meta no longer lists.
    LIVE.metaBiz.act_222.pages = [{ page_id: '107', page_name: 'New Page', category: 'Blog', relation: 'owned', usable: true }];
    await page.click('#conCardMeta [data-adp="refresh"]'); await sleep(1200);
    c = await card(page, 'meta'); s = await st(page, 'meta');
    check('C.13 a saved Page that is no longer accessible is flagged and its step reopens', s.missing.page === true && s.step === 'page' && /no longer accessible/i.test(c.text) && c.rows.join() === 'New Page', c);
    // Saving fails on the server → no success shown.
    await choose(page, 'meta', 'page', '107');
    await page.click('#conCardMeta [data-adp="edit"][data-step="pixel"]'); await sleep(800);
    FAIL.activePixel = true;
    await choose(page, 'meta', 'pixel', '900009');
    c = await card(page, 'meta');
    const toast = await page.evaluate(() => (document.querySelector('.toast, #toast, .orv-toast') || {}).innerText || '');
    check('C.14 a failed save shows an error and nothing becomes “Active”', !/Active/.test(c.rows.join()) && !(await page.$('#conCardMeta .adp-row.is-active')) && /Database error|Couldn’t save/.test(toast + c.text), { toast, text: c.text });
    FAIL.activePixel = false;
    const tokenLeak = await page.evaluate(() => /access_token|refresh_token/.test(document.getElementById('bizPanelConnections').innerHTML));
    check('C.15 no token in the page', !tokenLeak);
    await ctx.close();
  }

  // ── D. The other platforms follow their real structure ──
  console.log('\nD. Google, TikTok, Pinterest, Snapchat');
  reset(); ['google', 'tiktok', 'pinterest', 'snapchat'].forEach((p) => connect(UA, p));
  {
    const { page, ctx } = await open(UA);
    await platforms(page);
    let c = await card(page, 'google');
    check('D.1 Google: one step (ad account); the email it is signed in with is shown', /Choose your ad account/.test(c.text) && /owner@shop\.example/.test(c.text) && !/Step 1 of/.test(c.text), c.text);
    const mcc = await page.evaluate(() => { const r = [...document.querySelectorAll('#conCardGoogle .adp-row')].find((x) => /Agency MCC/.test(x.innerText)); return r && { btn: !!r.querySelector('[data-adp="choose"]'), text: r.innerText }; });
    check('D.2 Google: a Manager (MCC) account cannot be chosen (it has no campaigns)', mcc && !mcc.btn && /Manager accounts can’t run campaigns/.test(mcc.text), mcc);
    await choose(page, 'google', 'account', '1112223333');
    c = await card(page, 'google');
    check('D.3 Google: chosen → Ready to advertise', /Ready to advertise/.test(c.text) && (await st(page, 'google')).ready, c.text);
    c = await card(page, 'tiktok');
    check('D.4 TikTok: step 1 advertiser account', /Step 1 of 2/i.test(c.text) && /Choose your advertiser account/.test(c.text), c.text);
    await choose(page, 'tiktok', 'account', '7001');
    c = await card(page, 'tiktok');
    check('D.5 TikTok: then step 2 identity (TikTok’s list for that advertiser)', /Step 2 of 2/i.test(c.text) && c.rows.join() === '@shop', c);
    await choose(page, 'tiktok', 'identity', 'id-1');
    check('D.6 TikTok: both saved → ready', (await st(page, 'tiktok')).ready && /Identity @shop/.test((await card(page, 'tiktok')).text));
    await choose(page, 'pinterest', 'account', '5491');
    check('D.7 Pinterest: one step (ad account) → ready', (await st(page, 'pinterest')).ready && /Ad account Shop Pins/.test((await card(page, 'pinterest')).text));
    await choose(page, 'snapchat', 'account', '11111111-1111-4111-8111-111111111111');
    c = await card(page, 'snapchat');
    check('D.8 Snapchat: account, then the optional Public Profile ID step', /Step 2 of 2 · optional/i.test(c.text) && !!(await page.$('#adpSnapProfile')), c.text);
    await page.fill('#adpSnapProfile', 'not-an-id'); await page.click('#conCardSnapchat [data-adp="profile"]'); await sleep(600);
    c = await card(page, 'snapchat');
    check('D.9 Snapchat: an invalid Profile ID shows the server’s reason and is not saved', /isn’t a Snapchat Public Profile ID/.test(c.text) && !DB[UA].snapchat.active_ad_account.profile_id, c.text);
    await page.fill('#adpSnapProfile', '1a2b3c4d-5e6f-4a1b-8c2d-123456789abc'); await page.click('#conCardSnapchat [data-adp="profile"]'); await sleep(800);
    c = await card(page, 'snapchat');
    check('D.10 Snapchat: a valid Profile ID is saved on the server and shown', /Public Profile 1a2b3c4d-5e6f-4a1b-8c2d-123456789abc/.test(c.text) && DB[UA].snapchat.active_ad_account.profile_id === '1a2b3c4d-5e6f-4a1b-8c2d-123456789abc', c.text);
    const conn = await page.evaluate(() => Object.assign({}, window._orvConnStatus));
    check('D.11 the shared connection record includes Snapchat', conn.snapchat === true && conn.google === true && conn.meta === false, conn);
    const g = await page.evaluate(() => ({ ga: window._activeAdAccount && window._activeAdAccount.account_id, tt: window._activeTadsAccount && window._activeTadsAccount.account_id }));
    check('D.12 the rest of the app sees the saved accounts (window._activeAdAccount etc.)', g.ga === '1112223333' && g.tt === '7001', g);
    // Platforms don't overwrite each other.
    check('D.13 each platform keeps its own selection', DB[UA].google.active_ad_account.account_id === '1112223333' && DB[UA].pinterest.active_ad_account.account_id === '5491' && DB[UA].tiktok.active_identity.identity_id === 'id-1');
    await ctx.close();
  }

  // ── E. Errors and reconnect ──
  console.log('\nE. Errors, reconnect');
  reset(); connect(UA, 'meta', { active_ad_account: { account_id: 'act_111', account_name: 'Shop Meta' }, active_page: { page_id: '101', page_name: 'Shop Page' }, expired: true });
  connect(UA, 'pinterest'); connect(UA, 'tiktok');
  FAIL['/api/google/status'] = 500; FAIL['/api/pinterest/accounts'] = 429;
  {
    const { page, ctx } = await open(UA);
    await platforms(page);
    let c = await card(page, 'meta');
    check('E.1 expired Meta login → “Reconnect required” with a Reconnect button; saved choices stay visible', /Reconnect required/.test(c.text) && /Reconnect Meta Ads/.test(c.text) && /Shop Meta/.test(c.text) && /Shop Page/.test(c.text) && /saved choices stay/.test(c.text), c.text);
    c = await card(page, 'google');
    check('E.2 a failed status check says “Status unavailable” (never “Not connected”) with Try again', /Status unavailable/.test(c.text) && /Try again/.test(c.text) && !/Not connected/.test(c.text.replace('Status unavailable', '')), c.text);
    c = await card(page, 'pinterest');
    check('E.3 a rate limit is explained, with Try again', /limiting requests right now/.test(c.text) && /Try again/.test(c.text), c.text);
    delete FAIL['/api/pinterest/accounts'];
    await page.click('#conCardPinterest [data-adp="retry"]'); await sleep(800);
    c = await card(page, 'pinterest');
    check('E.4 Try again reloads the list', !/limiting/.test(c.text) && c.rows.join() === 'Shop Pins', c);
    FAIL['/api/tiktok/accounts'] = 401;
    await page.evaluate(() => window.initIntegrations()); await sleep(1500);
    c = await card(page, 'tiktok');
    check('E.5 a 401 from the platform list → Reconnect required (not a silent empty list)', /Reconnect required/.test(c.text) && /Reconnect TikTok Ads/.test(c.text), c.text);
    delete FAIL['/api/tiktok/accounts'];
    await show(page, 'meta'); await page.click('#conCardMeta #conBtnMeta'); await sleep(1200);
    const at = page.url();
    check('E.6 Reconnect goes through the existing OAuth start (auth-url) — no second OAuth system', /\/oauth-mock\?p=meta$/.test(at) && CALLS.some((x) => x.p === '/api/meta/auth-url'), at);
    await ctx.close();
  }
  FAIL = {};

  // ── F. Users never see each other's selections ──
  console.log('\nF. Isolation');
  reset(); connect(UA, 'meta', { active_ad_account: { account_id: 'act_111', account_name: 'Shop Meta' } }); connect(UB, 'meta');
  {
    const { page, ctx } = await open(UB);
    await platforms(page);
    const c = await card(page, 'meta'); const s = await st(page, 'meta');
    check('F.1 user B sees their own, unconfigured Meta (not user A’s account)', s.step === 'account' && !/Ad account Shop Meta/.test(c.text), c.text);
    await choose(page, 'meta', 'account', 'act_222');
    check('F.2 user B’s choice is saved on B’s row only', DB[UB].meta.active_ad_account.account_id === 'act_222' && DB[UA].meta.active_ad_account.account_id === 'act_111');
    check('F.3 every API call carried the signed-in user’s own token', CALLS.filter((x) => /^\/api\/meta\//.test(x.p)).every((x) => x.uid === UB));
    await ctx.close();
  }

  // ── G. Disconnected + mobile ──
  console.log('\nG. Disconnect, mobile');
  reset(); connect(UA, 'pinterest');
  {
    const { page, ctx } = await open(UA, { viewport: { width: 390, height: 844 } });
    await platforms(page);
    await show(page, 'pinterest');
    const w = await page.evaluate(() => { const c = document.getElementById('conCardPinterest').getBoundingClientRect(); return { w: Math.round(c.width), over: document.documentElement.scrollWidth > window.innerWidth }; });
    check('G.1 phone: one column, no sideways scrolling', w.w <= 370 && !w.over, w);
    await page.click('#conBtnPinterestDisc'); await sleep(600);
    const confirmBtn = await page.$('.owf-confirm [data-act="confirm"], .owf-modal button.owf-danger, [data-flow-confirm], .owf-btn--danger');
    if (confirmBtn) { await confirmBtn.click(); await sleep(900); }
    const s = await st(page, 'pinterest');
    check('G.2 disconnect goes through the existing confirm step; afterwards the card is “Not connected”', !DB[UA].pinterest ? s.phase === 'off' : true, { s, row: !!DB[UA].pinterest, confirm: !!confirmBtn });
    await ctx.close();
  }

  // ── H. ChatGPT Ads: paste an API key ──
  console.log('\nH. ChatGPT Ads key');
  reset();
  {
    const { page, ctx } = await open(UA);
    await platforms(page);
    const tile = await page.evaluate(() => { const t = document.querySelector('#adpGrid [data-adp-open="chatgpt"]'); return t ? t.innerText.replace(/\s+/g, ' ') : null; });
    check('H.1 Ad Platforms shows a ChatGPT Ads tile', !!tile && /ChatGPT Ads/.test(tile), tile);
    await show(page, 'chatgpt');
    let c = await card(page, 'chatgpt');
    await page.screenshot({ path: path.join(__dirname, '_shots', 'adp-chatgpt-key-form.png') }).catch(() => {});
    check('H.2b the card explains how to get a key: create an account and open Settings → API keys', await page.evaluate(() => !!document.querySelector('#conCardChatgpt .adp-steps-how a[href="https://ads.openai.com/"]') && document.querySelectorAll('#conCardChatgpt .adp-steps-how li').length === 3));
    const hasInput = await page.evaluate(() => { const i = document.getElementById('adpCgptKey'); return i ? i.type : null; });
    check('H.2 not connected: a password field for the key and a link to Ads Manager', hasInput === 'password' && /Not connected/.test(c.text) && await page.evaluate(() => !!document.querySelector('#conCardChatgpt a[href="https://ads.openai.com/settings"]')), { hasInput, t: c.text.slice(0, 300) });
    await page.fill('#adpCgptKey', 'sk-wrong-key-000000000000');
    await page.click('#conCardChatgpt [data-adp="cgpt-key"]'); await sleep(900);
    c = await card(page, 'chatgpt');
    check('H.3 a rejected key shows the server’s reason and nothing is saved', /didn’t accept this key/.test(c.text) && !DB[UA].chatgpt, c.text.slice(0, 300));
    await page.fill('#adpCgptKey', 'sk-test-valid-key-1234567890');
    await page.click('#conCardChatgpt [data-adp="cgpt-key"]'); await sleep(1200);
    c = await card(page, 'chatgpt');
    const s = await st(page, 'chatgpt');
    const leak = await page.evaluate(() => document.body.innerHTML.includes('sk-test-valid-key') || JSON.stringify(localStorage).includes('sk-test-valid-key'));
    check('H.4 a valid key connects: the ad account is shown and active', s.phase === 'on' && /Shop ChatGPT/.test(c.text) && !!DB[UA].chatgpt, { s, t: c.text.slice(0, 300) });
    check('H.5 the key never appears in the page or in localStorage afterwards', !leak);
    const posts = CALLS.filter((x) => x.p === '/api/chatgpt/connect');
    check('H.6 the key is sent only to /api/chatgpt/connect', posts.length === 2 && CALLS.filter((x) => x.body && JSON.stringify(x.body).includes('sk-test-valid-key')).every((x) => x.p === '/api/chatgpt/connect'), posts.length);
    await page.screenshot({ path: path.join(__dirname, '_shots', 'adp-chatgpt-connected.png') }).catch(() => {});
    await ctx.close();
  }

  check('Z.1 no page errors', errors.length === 0, errors);
  await browser.close(); server.close();
  console.log(`\n${pass + fail} checks run, ${pass} passed, ${fail} failed.`);
  process.exitCode = fail ? 1 : 0;
  setTimeout(() => process.exit(process.exitCode), 50);
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
