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
let REPORT = [], REPORT_FAIL = false;
let CALLS, BRAND, FORBID, LINKED, CUR_UID, EXTRA = [], TEAM = false; // TEAM: signed in as a member without a plan of their own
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
  if (TEAM) return [
    { id: WS_OWN, name: 'Max Studio', kind: 'business', isDefault: true, ownBusiness: true, role: 'owner', isOwner: true, canManage: true, memberCount: 1 },
    { id: WS_BAKERY, name: WSNAME[WS_BAKERY], kind: 'client', isDefault: false, ownBusiness: false, role: 'editor', isOwner: false, canManage: false, memberCount: 3, ownerName: 'Bea' },
  ];
  return [
    { id: WS_OWN, name: WSNAME[WS_OWN], kind: 'business', isDefault: true, ownBusiness: true, role: 'owner', isOwner: true, canManage: true, memberCount: 1 },
    { id: WS_BAKERY, name: WSNAME[WS_BAKERY], kind: 'client', isDefault: false, ownBusiness: false, role: 'owner', isOwner: true, canManage: true, memberCount: 3 },
    { id: WS_VIEW, name: WSNAME[WS_VIEW], kind: 'client', isDefault: false, ownBusiness: false, role: 'viewer', isOwner: false, canManage: false, memberCount: 2 },
  ].concat(EXTRA);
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
  if (p0 === '/api/report.pdf') { REPORT.push({ ws: h['x-workspace-id'], q: u.search, auth: !!h.authorization }); await sleep(250); return REPORT_FAIL ? json(422, { error: 'This workspace has no ad account yet. Connect one in Ad Platforms first.', code: 'NO_AD_ACCOUNTS' }) : route.fulfill({ status: 200, contentType: 'application/pdf', headers: Object.assign({ 'content-disposition': 'attachment; filename="Bakery-Bros-ad-report-2026-11-01-2026-11-30.pdf"', 'x-report-missing': '1', 'access-control-expose-headers': 'Content-Disposition, X-Report-Missing' }, cors), body: '%PDF-1.3 test' }); }
  if (h['x-workspace-id'] && (FORBID[h['x-workspace-id']] || ![WS_BAKERY, WS_VIEW].includes(h['x-workspace-id']))) return json(403, { error: 'You don’t have access to this workspace (anymore).', code: 'WORKSPACE_FORBIDDEN' });
  if (p0 === '/api/onboarding/state' && TEAM) return json(200, { eligible: false, stage: 'done', completed: true, flow: { enabled: false }, access: { active: false, state: 'none', route: 'app', planRequired: false, via: 'team', ownPlan: false, teams: [{ id: WS_BAKERY, name: 'Bakery Bros', role: 'editor' }] } });
  if (p0 === '/api/credits/status' && TEAM && ws === WS_BAKERY) return json(200, { balance: 880, plan: 'annual', shared: true, payer: { self: false, name: 'Bea' } });
  if (p0 === '/api/onboarding/state') return json(200, { eligible: false, stage: 'done', completed: true, flow: { enabled: false }, access: { active: true, state: 'active', route: 'app', planRequired: false, plan: 'monthly', expiresAt: iso(Date.now() + 20 * 864e5) } });
  if (p0 === '/api/entitlement') return json(200, { active: true, state: 'active', route: 'app' });
  if (p0 === '/api/credits/status') return json(200, { balance: 240, plan: 'monthly' });
  if (p0 === '/api/workspaces' && m === 'GET') return json(200, { workspaces: wsList(), current: ws });
  if (p0 === '/api/accounts') return json(200, accountsBody(ws));
  let tm;
  if (p0 === '/api/workspaces' && m === 'POST') { const w = { id: 'ws-new', name: String(body.name).trim(), kind: 'client', isDefault: false, ownBusiness: false, role: 'owner', isOwner: true, canManage: true, memberCount: 1 }; EXTRA.push(w); return json(201, { workspace: w }); }
  if ((tm = p0.match(/^\/api\/workspaces\/([^/]+)$/)) && m === 'PATCH') { WSNAME[tm[1]] = String(body.name).trim(); return json(200, { workspace: { id: tm[1], name: WSNAME[tm[1]] } }); }
  if ((tm = p0.match(/^\/api\/workspaces\/([^/]+)$/)) && m === 'DELETE') { EXTRA = EXTRA.filter((w) => w.id !== tm[1]); return json(200, { ok: true }); }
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
    const row = TEAM ? { id: CUR_UID, email: 'x@example.invalid', first_name: 'Max', created_at: iso(Date.now() - 864e5), preferences: {}, subscription_status: 'free', access_plan: null, access_expires_at: null, onboarding_completed: false, credits_balance: 0 }
      : { id: CUR_UID, email: 'x@example.invalid', first_name: 'Ann', created_at: iso(Date.now() - 864e5), preferences: {}, subscription_status: 'paid', access_plan: 'monthly', access_expires_at: iso(Date.now() + 20 * 864e5), onboarding_completed: true, credits_balance: 500 };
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
  async function open(uid, seed, at) {
    CUR_UID = uid;
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('dialog', (d) => d.accept());
    await page.route(API + '/**', apiRoute);
    await page.route(SBURL + '/**', sbRoute);
    const session = { access_token: jwt(uid), token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'refresh-fake', user: userOf(uid) };
    await page.addInitScript(([k, v, extra]) => { try { if (!sessionStorage.getItem('__seeded')) { Storage.prototype.setItem.call(localStorage, k, v); Object.keys(extra || {}).forEach((x) => Storage.prototype.setItem.call(localStorage, x, extra[x])); sessionStorage.setItem('__seeded', '1'); } localStorage.setItem('orv_consent_v1', JSON.stringify({ v: 1, ads: false, stats: false, hc: false, at: new Date().toISOString() })); } catch (_) {} }, [SB_KEY, JSON.stringify(session), seed || {}]);
    await page.goto(BASE + (at || '/app'), { waitUntil: 'domcontentloaded' });
    await ready(page);
    return { page, ctx };
  }
  async function ready(page) {
    await page.waitForFunction(() => { const a = document.querySelector('.app'), ov = document.getElementById('authOverlay'); return a && getComputedStyle(a).display !== 'none' && ov && getComputedStyle(ov).display === 'none'; }, null, { timeout: 20000 });
    await page.waitForFunction(() => window.camoWorkspaces && window.camoWorkspaces.loaded, null, { timeout: 15000 });
  }
  const apiCalls = (ws) => CALLS.filter((c) => c.p.startsWith('/api/') && (ws === undefined || c.ws === ws));
  let page, ctx;
  const shot = async (n, sel) => { if (!process.env.SHOTS) return; if (sel) { const h = await page.$(sel); if (h) return h.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }); } return page.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }); };
  async function openWsMenu() {
    await page.click('.orv-sb [data-onv-foot="workspace"]');
    await page.waitForSelector('#camoWsMenu .cwm-row', { timeout: 10000 });
    await sleep(350);
  }
  async function switchVia(id) {
    await openWsMenu();
    await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded' }), page.click('#camoWsMenu [data-cwm-go="' + id + '"]')]);
    await ready(page);
  }

  // ── A. Sidebar ──
  console.log('\nA. Sidebar: no switcher, Workspace item, profile block');
  ({ page, ctx } = await open(UA));
  await sleep(800);
  let r = await page.evaluate(() => ({
    sw: document.querySelectorAll('.cws-sw').length,
    ws: (document.querySelector('.orv-sb [data-onv-foot="workspace"]') || {}).textContent,
    settings: document.querySelectorAll('.orv-sb [data-onv-foot="settings"]').length,
    acct: (document.querySelector('.orv-sb .onv-acct') || {}).textContent,
  }));
  check('A.1 no workspace switcher next to the logo (or in the drawer)', r.sw === 0, r);
  check('A.2 a Workspace item shows the workspace you are in', /Workspace/.test(r.ws || '') && /Ann Agency/.test(r.ws || ''), r.ws);
  check('A.3 no separate Settings item in the sidebar', r.settings === 0);
  check('A.4 profile block: name, credits, plan and until when', /Ann/.test(r.acct) && /credit/.test(r.acct) && /until/i.test(r.acct), r.acct);
  check('A.5 no workspace header in the own business (server uses the default)', apiCalls().length > 0 && apiCalls().every((c) => c.ws === null), apiCalls().filter((c) => c.ws).slice(0, 3));
  await page.click('.orv-sb .onv-acct');
  await sleep(300);
  check('A.6 clicking the profile opens the existing Settings', await page.evaluate(() => { const m = document.getElementById('modal-settings'); return !!(m && m.classList.contains('open')); }));
  await page.evaluate(() => window.closeModal && window.closeModal('modal-settings'));
  r = await page.evaluate(() => Array.from(document.querySelectorAll('.orv-sb .onv-sec[data-sec="rs"] .onv-item')).map((b) => ({ t: b.style.getPropertyValue('--onv-t'), c: getComputedStyle(b.querySelector('.onv-ic')).color })));
  check('A.7 colour story: Research runs purple → mix → green', r.length === 3 && r[0].t === '0%' && r[1].t === '50%' && r[2].t === '100%' && r[0].c !== r[2].c, r);
  await page.evaluate(() => { localStorage.setItem('oriven_campaigns_11111111-2222-4333-8444-5555555555aa', JSON.stringify([{ id: 'own-1', name: 'Own campaign' }])); localStorage.setItem('orv_display_currency', 'EUR'); });
  check('A.8 brand identity loaded through /api/brand-core, never from the brand_cores table', CALLS.some((c) => c.p === '/api/brand-core' && c.m === 'GET') && !CALLS.some((c) => c.p === 'SB/rest/v1/brand_cores'), CALLS.filter((c) => /brand/.test(c.p)));
  await shot('ws-0-sidebar', '.orv-sb');

  // ── B. Workspace menu ──
  console.log('\nB. Workspace menu');
  EXTRA = Array.from({ length: 18 }, (_, i) => ({ id: 'ws-x' + i, name: 'Client ' + (i + 1), kind: 'client', isDefault: false, ownBusiness: false, role: 'owner', isOwner: true, canManage: true, memberCount: 1 }));
  const pageBefore = await page.evaluate(() => (document.querySelector('.page.active') || {}).id);
  await openWsMenu();
  r = await page.evaluate(() => { const m = document.getElementById('camoWsMenu').getBoundingClientRect(), s = document.querySelector('.orv-sb').getBoundingClientRect(), l = document.querySelector('.cwm-list'); const on = document.querySelector('.orv-sb [data-onv-foot="workspace"]'); return { page: (document.querySelector('.page.active') || {}).id, gap: m.left - s.right, top: m.top, bottom: innerHeight - m.bottom, rows: l.children.length, scrolls: l.scrollHeight > l.clientHeight + 50, lit: on.classList.contains('is-on') && on.getAttribute('aria-expanded') === 'true', cur: (document.querySelector('.cwm-row.is-on') || {}).textContent, text: document.getElementById('camoWsMenu').textContent, oldPage: !!document.getElementById('page-workspace') }; });
  check('B.1 a small menu right of the sidebar, inside the screen; the page behind it stays', r.page === pageBefore && r.gap >= 0 && r.gap < 30 && r.top >= 0 && r.bottom >= 0 && r.lit && !r.oldPage, r);
  check('B.2 lists every workspace, scrolls when there are many, marks the open one', r.rows === 21 && r.scrolls && /Ann Agency/.test(r.cur || ''), r);
  check('B.2b no Team, Chat, roles or invitations', !/Team|Chat|Invite|Viewer|Editor|people/i.test(r.text), r.text);
  await shot('ws-1-menu');
  await page.keyboard.press('Escape');
  check('B.2c Escape closes it and returns the focus to the item', await page.evaluate(() => !document.getElementById('camoWsMenu') && document.activeElement.getAttribute('data-onv-foot') === 'workspace'));
  await openWsMenu(); await page.mouse.click(1000, 400); await sleep(100);
  check('B.2d a click outside closes it', await page.evaluate(() => !document.getElementById('camoWsMenu')));
  EXTRA = [];
  await openWsMenu();
  await page.click('#camoWsMenu [data-cwm-new]');
  await page.fill('#camoWsMenu [data-cwm-create] input', 'New Client');
  await page.keyboard.press('Enter'); await sleep(500);
  check('B.2e a new workspace can be added from the menu', CALLS.some((c) => c.m === 'POST' && c.p === '/api/workspaces' && c.body.name === 'New Client') && await page.evaluate(() => /New Client/.test(document.getElementById('camoWsMenu').textContent)));
  await page.click('#camoWsMenu [data-cwm-edit="ws-new"]'); await page.click('#camoWsMenu [data-cwm-archive="ws-new"]'); await sleep(400);
  check('B.2f … and archived while editing it', CALLS.some((c) => c.m === 'DELETE' && c.p === '/api/workspaces/ws-new') && await page.evaluate(() => !/New Client/.test(document.getElementById('camoWsMenu').textContent)));
  // PDF report of a workspace that isn't open
  await page.click('#camoWsMenu [data-cwm-report="' + WS_BAKERY + '"]');
  r = await page.evaluate(() => { const f = document.querySelector('#camoWsMenu [data-cwm-make]'); return { t: f.textContent, p: f.period.value, l: f.lang.value, n: f.period.options.length, over: f.scrollWidth > f.clientWidth }; });
  check('B.2g Report opens in the row: period (last month first) and language', /Report for Bakery Bros/.test(r.t) && r.p === 'last_month' && r.l === 'en' && r.n === 5 && !r.over, r);
  await shot('ws-1b-report');
  await page.selectOption('#camoWsMenu select[name="lang"]', 'nl');
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), page.click('#camoWsMenu [data-cwm-make] button[type="submit"]')]);
  check('B.2h Download PDF: the file comes in, for that workspace, signed in, without switching', dl.suggestedFilename() === 'Bakery-Bros-ad-report-2026-11-01-2026-11-30.pdf' && REPORT.length === 1 && REPORT[0].ws === WS_BAKERY && REPORT[0].auth && /period=last_month&lang=nl/.test(REPORT[0].q), { f: dl.suggestedFilename(), REPORT });
  await sleep(200);
  check('B.2i an ad account that couldn’t be read is said out loud', await page.evaluate(() => /1 ad account couldn’t be read/.test(document.body.textContent)));
  REPORT_FAIL = true;
  await page.click('#camoWsMenu [data-cwm-report="' + WS_VIEW + '"]'); await page.click('#camoWsMenu [data-cwm-make] button[type="submit"]'); await sleep(700);
  check('B.2j no ad account → the reason is shown and nothing downloads; viewers may ask too', await page.evaluate(() => /no ad account yet/.test(document.body.textContent) && !!document.querySelector('#camoWsMenu [data-cwm-make] button[type="submit"]:not([disabled])')));
  REPORT_FAIL = false;
  await page.click('#camoWsMenu [data-cwm-cancel]');
  CALLS = [];
  await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded' }), page.click('#camoWsMenu [data-cwm-go="' + WS_BAKERY + '"]')]);
  await ready(page);
  await sleep(500);
  r = await page.evaluate(() => ({ ws: document.querySelector('.orv-sb [data-onv-foot="workspace"]').textContent, attr: document.documentElement.getAttribute('data-camo-ws') }));
  check('B.3 Switch reloads the app in Bakery', /Bakery Bros/.test(r.ws) && r.attr === 'client', r);
  const fromNew = apiCalls().slice(apiCalls().findIndex((c) => c.ws === WS_BAKERY));
  check('B.4 every API call of the reloaded app carries X-Workspace-Id: Bakery', fromNew.length > 3 && fromNew.every((c) => c.ws === WS_BAKERY), fromNew.filter((c) => c.ws !== WS_BAKERY).slice(0, 3));
  r = await page.evaluate(() => ({ camps: localStorage.getItem('oriven_campaigns_11111111-2222-4333-8444-5555555555aa'), cur: localStorage.getItem('orv_display_currency') }));
  check('B.5 the own business’s campaigns are not visible in Bakery (separate storage)', r.camps === null, r);
  check('B.6 account-level preferences are shared (display currency)', r.cur === 'EUR', r);
  await page.evaluate(() => localStorage.setItem('oriven_campaigns_11111111-2222-4333-8444-5555555555aa', JSON.stringify([{ id: 'bak-1', name: 'Bakery campaign', platform: 'meta' }])));
  r = await page.evaluate(() => Object.keys(localStorage).filter((k) => /oriven_campaigns_1/.test(k)).sort());
  check('B.7 Bakery’s copy is stored under its own key', r.length === 2 && r[1] === 'ws:ws-bakery:oriven_campaigns_11111111-2222-4333-8444-5555555555aa', r);
  // Rename
  await openWsMenu();
  CALLS = [];
  await page.click('#camoWsMenu [data-cwm-edit="' + WS_BAKERY + '"]');
  await shot('ws-2-rename');
  await page.fill('#camoWsMenu [data-cwm-rename] input', 'Bakery Brothers');
  await page.click('#camoWsMenu [data-cwm-rename] button[type="submit"]');
  await page.waitForFunction(() => /Bakery Brothers/.test(document.querySelector('.orv-sb [data-onv-foot="workspace"]').textContent), null, { timeout: 5000 }).catch(() => {});
  r = await page.evaluate(() => ({ side: document.querySelector('.orv-sb [data-onv-foot="workspace"]').textContent, row: (document.querySelector('#camoWsMenu .cwm-row.is-on') || {}).textContent }));
  const ren = CALLS.find((c) => c.m === 'PATCH' && c.p === '/api/workspaces/' + WS_BAKERY);
  check('B.8 rename is sent to the server and the new name shows in the sidebar and the list', ren && ren.body.name === 'Bakery Brothers' && /Bakery Brothers/.test(r.side) && /Bakery Brothers/.test(r.row || ''), { ren: ren && ren.body, r });
  await page.keyboard.press('Escape');
  WSNAME[WS_BAKERY] = 'Bakery Bros';

  // ── D. Ad Platforms ──
  console.log('\nD. Ad Platforms: five tiles, a detail per platform');
  await page.mouse.move(2, 2); // no tile under a leftover pointer (hover border)
  await page.evaluate(() => window._orvOpenPlatforms());
  await page.waitForSelector('#adpGrid .adp-tile', { timeout: 10000 });
  await sleep(500);
  r = await page.evaluate(() => {
    const vis = (el) => !!el && getComputedStyle(el).display !== 'none' && el.offsetParent !== null;
    const tiles = Array.from(document.querySelectorAll('#adpGrid .adp-tile'));
    return { n: tiles.length, names: tiles.map((t) => t.querySelector('.adp-tile__name').textContent), bg: [...new Set(tiles.map((t) => getComputedStyle(t).backgroundColor))], border: [...new Set(tiles.map((t) => getComputedStyle(t).borderTopColor))], size: [...new Set(tiles.map((t) => Math.round(t.getBoundingClientRect().width) + 'x' + Math.round(t.getBoundingClientRect().height)))],
      accounts: vis(document.getElementById('camoAccounts')), cards: Array.from(document.querySelectorAll('.adp-card')).filter(vis).length, ws: /Workspaces|Your logins|People/.test(document.getElementById('bizPanelConnections').innerText) };
  });
  check('D.1 five platform tiles: Google, Meta, TikTok, Pinterest, Snapchat', r.n === 5 && r.names.join() === 'Google Ads,Meta Ads,TikTok Ads,Pinterest Ads,Snapchat Ads', r.names);
  check('D.2 all tiles share one neutral background, border and size', r.bg.length === 1 && r.border.length === 1 && r.size.length === 1 && !/251, 188, 4|8, 102, 255|230, 0, 35|255, 252, 0/.test(r.bg[0]), r);
  check('D.3 no account/login/workspace blocks on the overview', !r.accounts && r.cards === 0 && !r.ws, r);
  await shot('ws-4-platforms');
  await page.click('#adpGrid [data-adp-open="meta"]');
  await page.waitForSelector('#camoAccounts .cws-login', { timeout: 10000 });
  r = await page.evaluate(() => {
    const vis = (el) => !!el && getComputedStyle(el).display !== 'none';
    const el = document.getElementById('camoAccounts');
    return { grid: vis(document.getElementById('adpGrid')), cards: Array.from(document.querySelectorAll('.adp-card')).filter(vis).map((c) => c.getAttribute('data-platform')), crumb: document.getElementById('adpCrumb').textContent, logins: el.querySelectorAll('.cws-login').length, text: el.textContent };
  });
  check('D.4 Meta opens on its own: crumb back, only the Meta card', !r.grid && r.cards.join() === 'meta' && /Ad Platforms/.test(r.crumb) && /Meta Ads/.test(r.crumb), r);
  check('D.5 its logins with their ad accounts', r.logins === 2 && /Agency login/.test(r.text) && /Ann \(Facebook\)/.test(r.text), r.logins);
  check('D.6 per account: default, this workspace, another workspace by name, not used', /Default here/.test(r.text) && /In this workspace/.test(r.text) && /In Ann Agency/.test(r.text) && /Not used/.test(r.text), r.text.slice(0, 500));
  await shot('ws-5-meta', '#bizPanelConnections');
  CALLS = [];
  await page.click('#camoAccounts [data-cws-link="acc-444"]');
  await page.waitForFunction(() => document.querySelectorAll('#camoAccounts [data-cws-link]').length === 0, null, { timeout: 8000 }).catch(() => {});
  const link = CALLS.find((c) => c.p === '/api/accounts/link');
  check('D.7 “Use in this workspace” links the account to Bakery (header + id), detail stays open', link && link.ws === WS_BAKERY && link.body.adAccountId === 'acc-444' && await page.evaluate(() => window.orvAdpView() === 'meta'), link);
  check('D.8 “Connect another Meta Ads login” is offered', await page.evaluate(() => !!Array.from(document.querySelectorAll('#camoAccounts [data-cws-connect="meta"]')).find((b) => /another/.test(b.textContent))));
  check('D.9 make default + remove are offered for linked accounts', await page.evaluate(() => !!document.querySelector('#camoAccounts [data-cws-default]') && !!document.querySelector('#camoAccounts [data-cws-unlink]')));
  await page.click('#adpCrumb [data-adp-back]');
  r = await page.evaluate(() => ({ grid: getComputedStyle(document.getElementById('adpGrid')).display, focus: document.activeElement && document.activeElement.getAttribute('data-adp-open') }));
  check('D.10 back returns to the five tiles (focus on Meta)', r.grid !== 'none' && r.focus === 'meta', r);
  LINKED[WS_BAKERY] = ['acc-222', 'acc-333'];

  // ── E. Publishing asks for the account and remembers it ──
  console.log('\nE. Publishing to the chosen account');
  await page.evaluate(() => { localStorage.setItem('oriven_campaigns_11111111-2222-4333-8444-5555555555aa', JSON.stringify([{ id: 'bak-1', name: 'Bakery campaign', platform: 'meta' }])); });
  CALLS = [];
  const pub = page.evaluate(() => window.apiFetch('/api/publish/meta', { method: 'POST', body: JSON.stringify({ campId: 'bak-1', pkg: { x: 1 }, opId: 'op1' }) }));
  await page.waitForSelector('.cws-modal', { timeout: 8000 });
  r = await page.evaluate(() => Array.from(document.querySelectorAll('.cws-modal .cws-pick__o')).map((x) => x.textContent));
  check('E.1 two accounts in the workspace → the user is asked which one', r.length === 2 && r[0].includes('Bakery Main') && r[1].includes('Bakery Promo'), r);
  await page.click('.cws-modal input[value="1"]');
  await page.click('.cws-modal [data-ok]');
  r = await pub;
  const pubs = CALLS.filter((c) => c.p === '/api/publish/meta');
  check('E.2 the publish is retried to the chosen account (333)', r.ok && pubs.length === 2 && !pubs[0].body.adAccountId && pubs[1].body.adAccountId === 'acc-333' && pubs[1].ws === WS_BAKERY, pubs.map((p) => p.body.adAccountId));
  r = await page.evaluate(() => (window._orvGetCampaigns() || []).find((c) => c.id === 'bak-1'));
  check('E.3 the campaign remembers its account', r && r.targets && r.targets.meta && r.targets.meta.adAccountId === 'acc-333', r);
  CALLS = [];
  await page.evaluate(() => window.apiFetch('/api/publish/meta', { method: 'POST', body: JSON.stringify({ campId: 'bak-1', pkg: { x: 1 }, opId: 'op2' }) }));
  const again = CALLS.filter((c) => c.p === '/api/publish/meta');
  check('E.4 the next publish of that campaign goes to its account without asking', again.length === 1 && again[0].body.adAccountId === 'acc-333' && !(await page.$('.cws-modal')), again.map((p) => p.body));

  // ── F. Viewer ──
  console.log('\nF. View-only workspace');
  await switchVia(WS_VIEW);
  await page.evaluate(() => window._orvOpenPlatforms());
  await page.waitForSelector('#adpGrid .adp-tile', { timeout: 10000 });
  await page.click('#adpGrid [data-adp-open="meta"]');
  await page.waitForSelector('#camoAccounts .cws-card', { timeout: 10000 });
  await sleep(400);
  r = await page.evaluate(() => ({ actions: document.querySelectorAll('#camoAccounts [data-cws-link], #camoAccounts [data-cws-connect], #camoAccounts [data-cws-disconnect], #camoAccounts [data-cws-default], #camoAccounts [data-cws-unlink]').length, note: document.getElementById('camoAccounts').textContent }));
  check('F.1 a viewer sees no account actions (and why)', r.actions === 0 && /only owners and editors/.test(r.note), r.actions);
  await openWsMenu();
  r = await page.evaluate(() => ({ own: !!document.querySelector('#camoWsMenu [data-cwm-edit="ws-own-a"]'), view: !!document.querySelector('#camoWsMenu [data-cwm-edit="ws-viewonly"]') }));
  check('F.3 a viewer can’t rename the workspace', r.own && !r.view, r);
  await page.keyboard.press('Escape');

  // ── G. Back to own business; separation holds ──
  console.log('\nG. Back to the own business');
  await switchVia(WS_OWN);
  r = await page.evaluate(() => JSON.parse(localStorage.getItem('oriven_campaigns_11111111-2222-4333-8444-5555555555aa') || 'null'));
  check('G.1 the own business’s campaigns are back, Bakery’s are not there', Array.isArray(r) && r.length === 1 && r[0].id === 'own-1', r);
  check('G.2 no workspace header again', apiCalls().slice(-5).every((c) => c.ws === null));
  await ctx.close();

  // ── I. Removed from a workspace / another account on this browser ──
  console.log('\nI. Safety: removed access, another account');
  ({ page, ctx } = await open(UA, { camo_ws_sel_v1: JSON.stringify({ u: UA, id: WS_BAKERY }) }));
  check('I.1 a saved client selection opens that workspace after a restart', await page.evaluate(() => window.camoWorkspaces.id()) === WS_BAKERY);
  FORBID[WS_BAKERY] = true;
  await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 15000 }), page.evaluate(() => window.apiFetch('/api/business/profile'))]);
  await ready(page);
  r = await page.evaluate(() => ({ id: window.camoWorkspaces.id(), sel: Storage.prototype.getItem.call(localStorage, 'camo_ws_sel_v1') }));
  check('I.2 access removed (403 WORKSPACE_FORBIDDEN) → back in the own business, selection cleared', r.id === null && r.sel === null, r);
  delete FORBID[WS_BAKERY];
  await ctx.close();
  CALLS = [];
  ({ page, ctx } = await open(UB, { camo_ws_sel_v1: JSON.stringify({ u: UA, id: WS_BAKERY }) }));
  r = await page.evaluate(() => ({ id: window.camoWorkspaces.id(), sel: Storage.prototype.getItem.call(localStorage, 'camo_ws_sel_v1') }));
  check('I.3 another person signing in on this browser never inherits the selection', r.id === null && r.sel === null && apiCalls().every((c) => c.ws === null), r);
  await page.setViewportSize({ width: 390, height: 844 });
  r = await page.evaluate(() => ({ sw: document.querySelectorAll('.cws-sw').length, ws: !!document.querySelector('.orv-mob-drawer [data-onv-foot="workspace"]'), set: document.querySelectorAll('.orv-mob-drawer [data-onv-foot="settings"]').length }));
  check('I.4 mobile drawer: Workspace item, no switcher, no Settings item', r.sw === 0 && r.ws && r.set === 0, r);
  await page.evaluate(() => document.querySelector('.orv-mob-drawer [data-onv-foot="workspace"]').click()); await sleep(500);
  r = await page.evaluate(() => { const m = document.getElementById('camoWsMenu'), b = m && m.getBoundingClientRect(); return b && { l: b.left, r: innerWidth - b.right, b: innerHeight - b.bottom, sheet: m.classList.contains('is-sheet'), rows: m.querySelectorAll('.cwm-row').length }; });
  check('I.5 on a phone the menu is a sheet inside the screen', r && r.sheet && r.l >= 0 && r.r >= 0 && r.b >= 0 && r.rows === 3, r);
  await shot('ws-9-mobile');
  await ctx.close();

  // ── K. A team member without a plan of their own ──
  console.log('\nK. Team member without a plan of their own');
  TEAM = true; CALLS = [];
  ({ page, ctx } = await open(UB));
  await page.waitForFunction(() => window.camoWorkspaces && window.camoWorkspaces.id() === 'ws-bakery', null, { timeout: 15000 }).catch(() => {});
  await ready(page);
  await sleep(800);
  r = await page.evaluate(() => ({ id: window.camoWorkspaces.id(), paywall: !!document.querySelector('#modal-paywall.open, .onx-paywall, #onxRoot'), acct: (document.querySelector('.orv-sb .onv-acct') || {}).textContent }));
  check('K.1 enters the app straight into the team workspace (no paywall, no onboarding)', r.id === WS_BAKERY && !r.paywall, r);
  const fromTeam = apiCalls().slice(apiCalls().findIndex((c) => c.ws === WS_BAKERY));
  check('K.2 from then on every API call is in that workspace', fromTeam.length > 2 && fromTeam.every((c) => c.ws === WS_BAKERY), fromTeam.filter((c) => c.ws !== WS_BAKERY).slice(0, 3));
  check('K.3 profile row: credits come from the owner (by name)', /Credits from Bea/.test(r.acct || '') && /880/.test(r.acct || ''), r.acct);
  await ctx.close();
  TEAM = false;

  check('J.1 no page errors', errors.length === 0, errors.slice(0, 5));
  await browser.close(); server.close();
  console.log('\n' + (pass + fail) + ' checks run, ' + pass + ' passed, ' + fail + ' failed.');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('CRASH', e); process.exit(1); });
