/* ════════════════════════════════════════════════════════════════
   Workspaces + accounts (2026-12) — js/workspaces.js, js/workspaces-ui.js,
   css/workspaces.css, the X-Workspace-Id header (js/supabase.js) and the
   brand identity through /api/brand-core (js/auth.js).

   The real app.html runs under a non-local host name. The API and Supabase
   are answered INSIDE the browser by a small mock of the new endpoints
   (/api/workspaces, /api/accounts, /api/publish/<platform>,
   /api/brand-core); its answers are fixtures — the server side (scoping,
   permissions, which account a campaign uses) is tested in
   oriven-backend/server/tests/workspaces.test.js.

   SAFETY: network fence (tests/_fence.js); fake session, no real account,
   nothing leaves the browser.
   RUN: node tests/workspaces.test.js
   ════════════════════════════════════════════════════════════════ */
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const BE = path.resolve(ROOT, '..', 'oriven-backend', 'server');
const express = require(require.resolve('express', { paths: [BE, ROOT] }));
const { chromium } = require('playwright');
const CHROME = process.env.CHROME_PATH || process.env.TEST_CHROME_PATH || 'C:/Users/Aleck/AppData/Local/ms-playwright/chromium-1255/chrome-win64/chrome.exe';
const PORT = 8979, HOST = 'app.orivenai.test', BASE = 'http://' + HOST + ':' + PORT;
const API = 'https://oriven-backand-clean.onrender.com', SBURL = 'https://rsqfoqitooxmkyrkuyzi.supabase.co';
const SB_KEY = 'sb-rsqfoqitooxmkyrkuyzi-auth-token';
let pass = 0, fail = 0;
function check(name, ok, info) { ok ? pass++ : fail++; console.log((ok ? 'PASS — ' : 'FAIL — ') + name + (ok || info === undefined ? '' : ' | ' + JSON.stringify(info).slice(0, 700))); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const iso = (ms) => new Date(ms).toISOString();

const app = express();
app.get('/app', (q, r) => r.sendFile(path.join(ROOT, 'app.html')));
app.use(express.static(ROOT));
const server = app.listen(PORT);

const UA = '11111111-2222-4333-8444-5555555555aa', UB = '11111111-2222-4333-8444-5555555555bb';
const WS_OWN = 'ws-own-a', WS_BAKERY = 'ws-bakery', WS_VIEW = 'ws-viewonly';
const userOf = (id) => ({ id, aud: 'authenticated', role: 'authenticated', email: id.slice(-2) + '@example.invalid', app_metadata: { provider: 'email' }, user_metadata: {}, created_at: iso(Date.now() - 864e5) });
function jwt(sub) { const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'); return b({ alg: 'HS256', typ: 'JWT' }) + '.' + b({ sub, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 }) + '.c2ln'; }

// ── mock server state ──
let CALLS, BRAND, FORBID, LINKED, CUR_UID;
function reset() {
  CALLS = []; FORBID = {};
  BRAND = { [WS_OWN]: { tagline: 'Own brand' }, [WS_BAKERY]: { tagline: 'Fresh every morning' } };
  LINKED = { [WS_OWN]: ['acc-111'], [WS_BAKERY]: ['acc-222', 'acc-333'], [WS_VIEW]: [] };
}
reset();
const ACCS = {
  'acc-111': { id: 'acc-111', provider: 'meta_ads', platform: 'meta', externalId: 'act_111', name: 'Ann Shop', currency: 'EUR', conn: 'c1' },
  'acc-222': { id: 'acc-222', provider: 'meta_ads', platform: 'meta', externalId: 'act_222', name: 'Bakery Main', currency: 'EUR', conn: 'c2' },
  'acc-333': { id: 'acc-333', provider: 'meta_ads', platform: 'meta', externalId: 'act_333', name: 'Bakery Promo', currency: 'EUR', conn: 'c2' },
  'acc-444': { id: 'acc-444', provider: 'meta_ads', platform: 'meta', externalId: 'act_444', name: 'Spare account', currency: 'EUR', conn: 'c2' },
};
const WSNAME = { [WS_OWN]: 'Ann Agency', [WS_BAKERY]: 'Bakery Bros', [WS_VIEW]: 'Florist (shared)' };
function wsList() {
  return [
    { id: WS_OWN, name: 'Ann Agency', kind: 'personal', isDefault: true, role: 'owner', isOwner: true },
    { id: WS_BAKERY, name: 'Bakery Bros', kind: 'client', isDefault: false, role: 'owner', isOwner: true },
    { id: WS_VIEW, name: 'Florist (shared)', kind: 'client', isDefault: false, role: 'viewer', isOwner: false },
  ];
}
function whereOf(accId, cur) { for (const w of Object.keys(LINKED)) if (LINKED[w].includes(accId)) return { id: w, name: WSNAME[w], isDefault: w === WS_OWN, current: w === cur }; return null; }
function accountsBody(ws) {
  const view = (a) => ({ id: a.id, provider: a.provider, platform: a.platform, externalId: a.externalId, name: a.name, currency: a.currency, workspace: whereOf(a.id, ws), settings: whereOf(a.id, ws) && whereOf(a.id, ws).current ? { page: a.id === 'acc-222' ? { id: 'P-BAKERY', name: 'Bakery Page' } : null, pixel: null, identity: null, profile: null } : null });
  return {
    workspace: wsList().find((w) => w.id === ws),
    connections: [
      { id: 'c1', provider: 'meta_ads', platform: 'meta', label: 'Meta Ads', login: 'Ann (Facebook)', status: 'active', connectedAt: iso(Date.now() - 9e8), legacy: true, accounts: [view(ACCS['acc-111'])] },
      { id: 'c2', provider: 'meta_ads', platform: 'meta', label: 'Meta Ads', login: 'Agency login', status: 'active', connectedAt: iso(Date.now() - 3e8), legacy: false, accounts: [view(ACCS['acc-222']), view(ACCS['acc-333']), view(ACCS['acc-444'])] },
    ],
    workspaceAccounts: (LINKED[ws] || []).map((id, i) => Object.assign(view(ACCS[id]), { isDefault: i === 0, connection: { id: ACCS[id].conn, login: ACCS[id].conn === 'c1' ? 'Ann (Facebook)' : 'Agency login', status: 'active', mine: true } })),
  };
}
async function apiRoute(route) {
  const req = route.request(); const u = new URL(req.url()); const m = req.method();
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
  const json = (s, b) => route.fulfill({ status: s, contentType: 'application/json', headers: cors, body: JSON.stringify(b) });
  const h = req.headers();
  const ws = h['x-workspace-id'] || WS_OWN;
  let body = null; try { body = req.postData() ? JSON.parse(req.postData()) : null; } catch (_) {}
  const p0 = u.pathname;
  CALLS.push({ m, p: p0, ws: h['x-workspace-id'] || null, body });
  if (h['x-workspace-id'] && (FORBID[h['x-workspace-id']] || ![WS_BAKERY, WS_VIEW].includes(h['x-workspace-id']))) return json(403, { error: 'You don’t have access to this workspace (anymore).', code: 'WORKSPACE_FORBIDDEN' });
  if (p0 === '/api/onboarding/state') return json(200, { eligible: false, stage: 'done', completed: true, flow: { enabled: false }, access: { active: true, state: 'active', route: 'app', planRequired: false, plan: 'monthly', expiresAt: iso(Date.now() + 20 * 864e5) } });
  if (p0 === '/api/entitlement') return json(200, { active: true, state: 'active', route: 'app' });
  if (p0 === '/api/workspaces' && m === 'GET') return json(200, { workspaces: wsList(), current: ws });
  if (p0 === '/api/accounts') return json(200, accountsBody(ws));
  if (p0 === '/api/accounts/link' && m === 'POST') { if (ws === WS_VIEW) return json(403, { code: 'WORKSPACE_READ_ONLY', error: 'read only' }); LINKED[ws] = (LINKED[ws] || []).concat([body.adAccountId]); return json(200, { ok: true }); }
  if (p0 === '/api/brand-core') {
    if (m === 'GET') return json(200, { brandCore: BRAND[ws] || null });
    if (m === 'PUT') { BRAND[ws] = body.brandCore; return json(200, { ok: true }); }
  }
  const pm = p0.match(/^\/api\/publish\/(meta)$/);
  if (pm && m === 'POST') {
    const linked = LINKED[ws] || [];
    if (!body.adAccountId && linked.length > 1) return json(409, { ok: false, code: 'ACCOUNT_REQUIRED', error: 'choose', accounts: linked.map((id, i) => ({ id, externalId: ACCS[id].externalId, name: ACCS[id].name, currency: 'EUR', isDefault: i === 0, reconnect: false })) });
    if (body.adAccountId && !linked.includes(body.adAccountId)) return json(409, { ok: false, code: 'ACCOUNT_NOT_IN_WORKSPACE', error: 'not here', accounts: linked.map((id) => ({ id, externalId: ACCS[id].externalId, name: ACCS[id].name })) });
    const acc = ACCS[body.adAccountId || linked[0]];
    return json(200, { ok: true, platform: 'meta', status: 'paused', campaignId: '9' + acc.externalId.slice(4), accountId: acc.externalId, accountName: acc.name, adAccountId: acc.id, target: { platform: 'meta', adAccountId: acc.id, externalAccountId: acc.externalId, accountName: acc.name, pageId: 'P1' } });
  }
  if (/^\/api\/(google|meta|tiktok|pinterest|snapchat)\/status$/.test(p0)) return json(200, { connected: false });
  return json(200, {});
}
async function sbRoute(route) {
  const req = route.request(); const u = new URL(req.url());
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
  if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
  CALLS.push({ m: req.method(), p: 'SB' + u.pathname });
  const wantsObject = /vnd\.pgrst\.object/.test(req.headers()['accept'] || '');
  if (u.pathname === '/rest/v1/profiles') {
    const row = { id: CUR_UID, email: 'x@example.invalid', first_name: 'Ann', created_at: iso(Date.now() - 864e5), preferences: {}, subscription_status: 'paid', access_plan: 'monthly', access_expires_at: iso(Date.now() + 20 * 864e5), onboarding_completed: true, credits_balance: 500 };
    return route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(wantsObject ? row : [row]) });
  }
  if (u.pathname === '/auth/v1/user') return route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(userOf(CUR_UID)) });
  if (u.pathname.startsWith('/rest/v1/')) return route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: wantsObject ? 'null' : '[]' });
  return route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: '{}' });
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--host-resolver-rules=MAP ' + HOST + ' 127.0.0.1'] });
  require('./_fence').fenceBrowser(browser, BASE);
  const errors = [];
  async function open(uid, seed) {
    CUR_UID = uid;
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('dialog', (d) => d.accept());
    await page.route(API + '/**', apiRoute);
    await page.route(SBURL + '/**', sbRoute);
    const session = { access_token: jwt(uid), token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'refresh-fake', user: userOf(uid) };
    await page.addInitScript(([k, v, extra]) => { try { if (!sessionStorage.getItem('__seeded')) { Storage.prototype.setItem.call(localStorage, k, v); Object.keys(extra || {}).forEach((x) => Storage.prototype.setItem.call(localStorage, x, extra[x])); sessionStorage.setItem('__seeded', '1'); } localStorage.setItem('orv_consent_v1', JSON.stringify({ v: 1, ads: false, stats: false, hc: false, at: new Date().toISOString() })); } catch (_) {} }, [SB_KEY, JSON.stringify(session), seed || {}]);
    await page.goto(BASE + '/app', { waitUntil: 'domcontentloaded' });
    await ready(page);
    return { page, ctx };
  }
  async function ready(page) {
    await page.waitForFunction(() => { const a = document.querySelector('.app'), ov = document.getElementById('authOverlay'); return a && getComputedStyle(a).display !== 'none' && ov && getComputedStyle(ov).display === 'none'; }, null, { timeout: 20000 });
    await page.waitForFunction(() => window.camoWorkspaces && window.camoWorkspaces.loaded, null, { timeout: 15000 });
  }
  const apiCalls = (ws) => CALLS.filter((c) => c.p.startsWith('/api/') && (ws === undefined || c.ws === ws));

  // ── A. Own business ──
  console.log('\nA. Own business (default workspace)');
  let { page, ctx } = await open(UA);
  let r = await page.evaluate(() => { const b = document.querySelector('.orv-sb .cws-sw__btn'); return { name: b && b.textContent, client: document.querySelector('.orv-sb .cws-sw').classList.contains('is-client') }; });
  check('A.1 the sidebar switcher shows the own business', r.name && r.name.includes('Ann Agency') && r.name.includes('Own business') && !r.client, r);
  check('A.2 no workspace header in the own business (server uses the default)', apiCalls().length > 0 && apiCalls().every((c) => c.ws === null), apiCalls().filter((c) => c.ws).slice(0, 3));
  await page.evaluate(() => { localStorage.setItem('oriven_campaigns_11111111-2222-4333-8444-5555555555aa', JSON.stringify([{ id: 'own-1', name: 'Own campaign' }])); localStorage.setItem('orv_display_currency', 'EUR'); });
  check('A.3 brand identity loaded through /api/brand-core, never from the brand_cores table', CALLS.some((c) => c.p === '/api/brand-core' && c.m === 'GET') && !CALLS.some((c) => c.p === 'SB/rest/v1/brand_cores'), CALLS.filter((c) => /brand/.test(c.p)));

  // ── B. Switch to a client ──
  console.log('\nB. Switching to a client workspace');
  await page.click('.orv-sb .cws-sw__btn');
  r = await page.evaluate(() => Array.from(document.querySelectorAll('.orv-sb .cws-sw__opt')).map((b) => b.textContent));
  check('B.1 the menu lists own business + clients (with role)', r.length === 3 && r.some((t) => t.includes('Bakery Bros')) && r.some((t) => t.includes('Viewer')), r);
  CALLS = [];
  await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded' }), page.click('.orv-sb .cws-sw__opt[data-cws-go="' + WS_BAKERY + '"]')]);
  await ready(page);
  r = await page.evaluate(() => ({ name: document.querySelector('.orv-sb .cws-sw__btn').textContent, client: document.querySelector('.orv-sb .cws-sw').classList.contains('is-client'), attr: document.documentElement.getAttribute('data-camo-ws') }));
  check('B.2 after the switch the app reloads in Bakery (switcher, client marker)', r.name.includes('Bakery Bros') && r.client && r.attr === 'client', r);
  const shot = async (n, sel) => { if (!process.env.SHOTS) return; if (sel) { const h = await page.$(sel); if (h) return h.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }); } return page.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }); };
  await page.click('.orv-sb .cws-sw__btn'); await sleep(150); await shot('1-switcher-open'); await page.click('.orv-sb .cws-sw__btn'); await sleep(100);
  // (requests still in flight from the page that was left are not counted:
  // everything from the new page's first request on)
  const fromNew = apiCalls().slice(apiCalls().findIndex((c) => c.ws === WS_BAKERY));
  check('B.3 every API call of the reloaded app carries X-Workspace-Id: Bakery', fromNew.length > 3 && fromNew.every((c) => c.ws === WS_BAKERY), fromNew.filter((c) => c.ws !== WS_BAKERY).slice(0, 3));
  r = await page.evaluate(() => ({ camps: localStorage.getItem('oriven_campaigns_11111111-2222-4333-8444-5555555555aa'), cur: localStorage.getItem('orv_display_currency') }));
  check('B.4 the own business’s campaigns are not visible in Bakery (separate storage)', r.camps === null, r);
  check('B.5 account-level preferences are shared (display currency)', r.cur === 'EUR', r);
  await page.evaluate(() => localStorage.setItem('oriven_campaigns_11111111-2222-4333-8444-5555555555aa', JSON.stringify([{ id: 'bak-1', name: 'Bakery campaign', platform: 'meta' }])));
  r = await page.evaluate(() => Object.keys(localStorage).filter((k) => /oriven_campaigns_1/.test(k)).sort());
  check('B.6 Bakery’s copy is stored under its own key, next to the own business’s', r.length === 2 && r[0] === 'oriven_campaigns_11111111-2222-4333-8444-5555555555aa' && r[1] === 'ws:ws-bakery:oriven_campaigns_11111111-2222-4333-8444-5555555555aa', r);
  r = await page.evaluate(() => window.S && window.S.brandCore ? window.S.brandCore.tagline : (typeof S !== 'undefined' && S.brandCore ? S.brandCore.tagline : null));
  check('B.7 Bakery’s brand identity is loaded (not the own business’s)', r === 'Fresh every morning' || CALLS.some((c) => c.p === '/api/brand-core' && c.ws === WS_BAKERY), r);

  // ── C. Accounts dashboard ──
  console.log('\nC. Accounts dashboard');
  await page.evaluate(() => window._orvOpenPlatforms());
  await page.waitForSelector('#camoAccounts .cws-grid', { timeout: 10000 });
  r = await page.evaluate(() => { const el = document.getElementById('camoAccounts'); return { h: el.querySelector('.cws-h').textContent, rows: Array.from(el.querySelectorAll('.cws-row')).map((x) => x.textContent), logins: el.querySelectorAll('.cws-login').length, text: el.textContent }; });
  check('C.1 shows the workspace and its two Meta ad accounts (default marked, Page shown)', r.h === 'Bakery Bros' && r.rows.length === 2 && r.rows[0].includes('Default') && r.rows[0].includes('Bakery Page') && /new campaigns ask which one/.test(r.text), r);
  check('C.2 lists both Meta logins of the user', r.logins === 2 && r.text.includes('Agency login') && r.text.includes('Ann (Facebook)'), r.logins);
  check('C.3 shows where each ad account is used (another workspace by name)', r.text.includes('Ann Agency') && r.text.includes('This workspace'));
  await shot('2-accounts', '#camoAccounts');
  CALLS = [];
  await page.click('#camoAccounts [data-cws-link="acc-444"]');
  await page.waitForFunction(() => Array.from(document.querySelectorAll('#camoAccounts .cws-row')).length === 3, null, { timeout: 8000 });
  const link = CALLS.find((c) => c.p === '/api/accounts/link');
  check('C.4 “Use in this workspace” links the account to Bakery (header + id)', link && link.ws === WS_BAKERY && link.body.adAccountId === 'acc-444', link);
  check('C.5 “Connect another Meta login” is offered', await page.evaluate(() => !!Array.from(document.querySelectorAll('#camoAccounts [data-cws-connect="meta"]')).find((b) => /another/.test(b.textContent))));
  LINKED[WS_BAKERY] = ['acc-222', 'acc-333'];

  // ── D. Publishing asks for the account and remembers it ──
  console.log('\nD. Publishing to the chosen account');
  await page.evaluate(() => { localStorage.setItem('oriven_campaigns_11111111-2222-4333-8444-5555555555aa', JSON.stringify([{ id: 'bak-1', name: 'Bakery campaign', platform: 'meta' }])); });
  CALLS = [];
  const pub = page.evaluate(() => window.apiFetch('/api/publish/meta', { method: 'POST', body: JSON.stringify({ campId: 'bak-1', pkg: { x: 1 }, opId: 'op1' }) }));
  await page.waitForSelector('.cws-modal', { timeout: 8000 });
  await sleep(100); await shot('3-picker');
  r = await page.evaluate(() => Array.from(document.querySelectorAll('.cws-modal .cws-pick__o')).map((x) => x.textContent));
  check('D.1 two accounts in the workspace → the user is asked which one', r.length === 2 && r[0].includes('Bakery Main') && r[1].includes('Bakery Promo'), r);
  await page.click('.cws-modal input[value="1"]');
  await page.click('.cws-modal [data-ok]');
  r = await pub;
  const pubs = CALLS.filter((c) => c.p === '/api/publish/meta');
  check('D.2 the publish is retried to the chosen account (333) and succeeds', r.ok && pubs.length === 2 && !pubs[0].body.adAccountId && pubs[1].body.adAccountId === 'acc-333' && pubs[1].ws === WS_BAKERY, pubs.map((p) => p.body.adAccountId));
  r = await page.evaluate(() => (window._orvGetCampaigns() || []).find((c) => c.id === 'bak-1'));
  check('D.3 the campaign remembers its account', r && r.targets && r.targets.meta && r.targets.meta.adAccountId === 'acc-333', r);
  await page.evaluate((d) => window._orvMarkPublished('bak-1', d), { campaignId: '9333', accountId: 'act_333', accountName: 'Bakery Promo', target: { platform: 'meta', adAccountId: 'acc-333', externalAccountId: 'act_333', accountName: 'Bakery Promo', pageId: 'P1' } });
  r = await page.evaluate(() => (window._orvGetCampaigns() || []).find((c) => c.id === 'bak-1'));
  check('D.4 after publishing, the server’s record (account + Page) is kept on the campaign', r.target && r.target.adAccountId === 'acc-333' && r.target.pageId === 'P1' && r.destinationAccountName === 'Bakery Promo', r);
  CALLS = [];
  r = await page.evaluate(() => window.apiFetch('/api/publish/meta', { method: 'POST', body: JSON.stringify({ campId: 'bak-1', pkg: { x: 1 }, opId: 'op2' }) }));
  const again = CALLS.filter((c) => c.p === '/api/publish/meta');
  check('D.5 the next publish of that campaign goes to its account without asking', again.length === 1 && again[0].body.adAccountId === 'acc-333' && !(await page.$('.cws-modal')), again.map((p) => p.body));
  await page.evaluate(() => localStorage.setItem('oriven_campaigns_11111111-2222-4333-8444-5555555555aa', JSON.stringify([{ id: 'bak-2', name: 'Cancelled', platform: 'meta' }])));
  CALLS = [];
  const cancelled = page.evaluate(() => window.apiFetch('/api/publish/meta', { method: 'POST', body: JSON.stringify({ campId: 'bak-2', pkg: {} }) }));
  await page.waitForSelector('.cws-modal');
  await page.click('.cws-modal [data-x]');
  r = await cancelled;
  check('D.6 cancelling the choice publishes nothing', r.ok === false && r.data.code === 'ACCOUNT_REQUIRED' && CALLS.filter((c) => c.p === '/api/publish/meta').length === 1, r);

  // ── E. Viewer ──
  console.log('\nE. View-only workspace');
  await page.click('.orv-sb .cws-sw__btn');
  await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded' }), page.click('.orv-sb .cws-sw__opt[data-cws-go="' + WS_VIEW + '"]')]);
  await ready(page);
  await page.evaluate(() => window._orvOpenPlatforms());
  await page.waitForSelector('#camoAccounts .cws-grid', { timeout: 10000 });
  r = await page.evaluate(() => ({ sw: document.querySelector('.orv-sb .cws-sw__btn').textContent, actions: document.querySelectorAll('#camoAccounts [data-cws-link], #camoAccounts [data-cws-connect], #camoAccounts [data-cws-disconnect], #camoAccounts [data-cws-default]').length }));
  check('E.1 a viewer sees “view only” and no account actions', /view only/.test(r.sw) && r.actions === 0, r);

  // ── F. Back to own business; separation holds ──
  console.log('\nF. Back to the own business');
  await page.click('.orv-sb .cws-sw__btn');
  await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded' }), page.click('.orv-sb .cws-sw__opt[data-cws-go="' + WS_OWN + '"]')]);
  await ready(page);
  r = await page.evaluate(() => JSON.parse(localStorage.getItem('oriven_campaigns_11111111-2222-4333-8444-5555555555aa') || 'null'));
  check('F.1 the own business’s campaigns are back, Bakery’s are not there', Array.isArray(r) && r.length === 1 && r[0].id === 'own-1', r);
  check('F.2 no workspace header again', apiCalls().slice(-5).every((c) => c.ws === null));
  await ctx.close();

  // ── G. Removed from a workspace / another account on this browser ──
  console.log('\nG. Safety: removed access, another account');
  ({ page, ctx } = await open(UA, { camo_ws_sel_v1: JSON.stringify({ u: UA, id: WS_BAKERY }) }));
  check('G.1 a saved client selection opens that workspace after a restart', await page.evaluate(() => window.camoWorkspaces.id()) === WS_BAKERY);
  FORBID[WS_BAKERY] = true;
  await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 15000 }), page.evaluate(() => window.apiFetch('/api/business/profile'))]);
  await ready(page);
  r = await page.evaluate(() => ({ id: window.camoWorkspaces.id(), sel: Storage.prototype.getItem.call(localStorage, 'camo_ws_sel_v1') }));
  check('G.2 access removed (403 WORKSPACE_FORBIDDEN) → back in the own business, selection cleared', r.id === null && r.sel === null, r);
  delete FORBID[WS_BAKERY];
  await ctx.close();
  CALLS = [];
  ({ page, ctx } = await open(UB, { camo_ws_sel_v1: JSON.stringify({ u: UA, id: WS_BAKERY }) }));
  r = await page.evaluate(() => ({ id: window.camoWorkspaces.id(), sel: Storage.prototype.getItem.call(localStorage, 'camo_ws_sel_v1') }));
  check('G.3 another person signing in on this browser never inherits the selection', r.id === null && r.sel === null && apiCalls().every((c) => c.ws === null), r);
  await ctx.close();

  check('H.1 no page errors', errors.length === 0, errors.slice(0, 5));
  await browser.close(); server.close();
  console.log('\n' + (pass + fail) + ' checks run, ' + pass + ' passed, ' + fail + ' failed.');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('CRASH', e); process.exit(1); });
