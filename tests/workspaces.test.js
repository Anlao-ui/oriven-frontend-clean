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
let CALLS, BRAND, FORBID, LINKED, CUR_UID, INVITES, MSGS, TEAM = false, SEATS = null, INVITE_FULL = null; // TEAM: signed in as a member without a plan of their own
function reset() {
  CALLS = []; FORBID = {}; INVITES = []; MSGS = [{ id: 'm1', body: 'Welcome to the team', createdAt: iso(Date.now() - 6e5), author: 'Cas', mine: false }];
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
  if (p0 === '/api/onboarding/state' && TEAM) return json(200, { eligible: false, stage: 'done', completed: true, flow: { enabled: false }, access: { active: false, state: 'none', route: 'app', planRequired: false, via: 'team', ownPlan: false, teams: [{ id: WS_BAKERY, name: 'Bakery Bros', role: 'editor' }] } });
  if (p0 === '/api/credits/status' && TEAM && ws === WS_BAKERY) return json(200, { balance: 880, plan: 'annual', shared: true, payer: { self: false, name: 'Bea' } });
  if (p0 === '/api/onboarding/state') return json(200, { eligible: false, stage: 'done', completed: true, flow: { enabled: false }, access: { active: true, state: 'active', route: 'app', planRequired: false, plan: 'monthly', expiresAt: iso(Date.now() + 20 * 864e5) } });
  if (p0 === '/api/entitlement') return json(200, { active: true, state: 'active', route: 'app' });
  if (p0 === '/api/credits/status') return json(200, { balance: 240, plan: 'monthly' });
  if (p0 === '/api/workspaces' && m === 'GET') return json(200, { workspaces: wsList(), current: ws });
  if (p0 === '/api/accounts') return json(200, accountsBody(ws));
  // ── team (2026-12): members, invitations, chat, accepting ──
  let tm;
  if ((tm = p0.match(/^\/api\/workspaces\/([^/]+)$/)) && m === 'PATCH') { WSNAME[tm[1]] = String(body.name).trim(); return json(200, { workspace: { id: tm[1], name: WSNAME[tm[1]] } }); }
  if ((tm = p0.match(/^\/api\/workspaces\/([^/]+)\/members$/)) && m === 'GET') {
    const viewer = tm[1] === WS_VIEW;
    return json(200, { seats: SEATS || { max: 10, members: 2, pending: INVITES.filter((i) => i.status === 'pending').length, used: 2 + INVITES.filter((i) => i.status === 'pending').length, available: 8 - INVITES.filter((i) => i.status === 'pending').length, active: true, planId: 'monthly', planName: 'Monthly' }, members: [
      { userId: UA, email: 'aa@example.invalid', name: 'Ann Owner', role: viewer ? 'viewer' : 'owner', you: true, isPrimaryOwner: !viewer, joinedAt: iso(Date.now() - 9e8), canChangeRole: false, canRemove: viewer },
      { userId: 'u-cas', email: 'cas@example.invalid', name: 'Cas Editor', role: 'editor', you: false, isPrimaryOwner: viewer, joinedAt: iso(Date.now() - 3e8), canChangeRole: !viewer, canRemove: !viewer },
    ] });
  }
  if ((tm = p0.match(/^\/api\/workspaces\/([^/]+)\/members\/([^/]+)$/)) && m === 'PATCH') return json(200, { member: { userId: tm[2], role: body.role } });
  if ((tm = p0.match(/^\/api\/workspaces\/([^/]+)\/invitations$/))) {
    if (m === 'GET') return json(200, { invitations: INVITES });
    if (INVITE_FULL) return json(409, { error: 'All 10 seats in this workspace are taken (9 people, 1 open invitation). Remove someone or revoke an invitation first.', code: 'TEAM_LIMIT_REACHED', seats: INVITE_FULL });
    const sent = /sent/.test(body.email);
    const inv = { id: 'inv' + (INVITES.length + 1), email: body.email, role: body.role, status: 'pending', createdAt: iso(Date.now()), expiresAt: iso(Date.now() + 7 * 864e5), lastSentAt: iso(Date.now()), sendCount: 1, delivery: sent ? 'sent:resend' : 'not_sent:email_off' };
    INVITES.unshift(inv);
    return json(201, Object.assign({ invitation: inv, emailSent: sent, delivery: sent ? 'resend' : 'email_off' }, sent ? {} : { acceptUrl: BASE + '/app?invite=TOKEN_' + inv.id + '_abcdefghijklmnopqrstuvwxyz' }));
  }
  if ((tm = p0.match(/^\/api\/workspaces\/([^/]+)\/invitations\/([^/]+)$/)) && m === 'DELETE') { INVITES.forEach((i) => { if (i.id === tm[2]) i.status = 'revoked'; }); return json(200, { id: tm[2], status: 'revoked' }); }
  if ((tm = p0.match(/^\/api\/workspaces\/([^/]+)\/messages$/))) {
    if (m === 'GET') return json(200, { messages: MSGS });
    const msg = { id: 'm' + (MSGS.length + 1), body: body.body, createdAt: iso(Date.now()), author: 'Ann Owner', mine: true };
    MSGS.push(msg); return json(201, { message: msg });
  }
  if (p0.startsWith('/api/invitations/') && m === 'GET') return json(200, { invitation: { status: 'pending', role: 'editor', workspaceName: 'Bakery Bros', inviterName: 'Bea', expiresAt: iso(Date.now() + 864e5), email: 'aa@example.invalid', emailMatches: true, alreadyMember: false } });
  if (p0 === '/api/invitations/accept' && m === 'POST') return json(200, { workspace: { id: WS_BAKERY, name: 'Bakery Bros' }, role: 'editor' });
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
  async function openWorkspacePage(tab) {
    await page.click('.orv-sb [data-onv-foot="workspace"]');
    await page.waitForSelector('#page-workspace.active .cwp-ws', { timeout: 10000 });
    if (tab) { await page.click('#page-workspace [data-cwp-tab="' + tab + '"]'); await sleep(250); }
  }
  async function switchVia(id) {
    await openWorkspacePage();
    await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded' }), page.click('#page-workspace [data-cwp-switch="' + id + '"]')]);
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

  // ── B. Workspace page ──
  console.log('\nB. Workspace page');
  await openWorkspacePage();
  await sleep(300);
  r = await page.evaluate(() => ({ url: location.search, rows: Array.from(document.querySelectorAll('#page-workspace .cwp-ws')).map((x) => x.textContent), lit: document.querySelector('.orv-sb [data-onv-foot="workspace"]').classList.contains('is-on'), modal: !!document.querySelector('.cws-modal') }));
  check('B.1 opens as a full page (no popup), /app?view=workspace, item lit', r.url === '?view=workspace' && r.lit && !r.modal, r);
  check('B.2 lists every workspace: own business marked, where you are, roles, people', r.rows.length === 3 && /Own business/.test(r.rows[0]) && /You’re here/.test(r.rows[0]) && /Viewer/.test(r.rows[2]) && /3 people/.test(r.rows[1]), r.rows);
  await shot('ws-1-page');
  CALLS = [];
  await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded' }), page.click('#page-workspace [data-cwp-switch="' + WS_BAKERY + '"]')]);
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
  await openWorkspacePage();
  CALLS = [];
  await page.click('#page-workspace [data-cwp-rename="' + WS_BAKERY + '"]');
  await page.fill('#page-workspace [data-cwp-renameform] input', 'Bakery Brothers');
  await page.click('#page-workspace [data-cwp-renameform] button[type="submit"]');
  await page.waitForFunction(() => /Bakery Brothers/.test(document.querySelector('.orv-sb [data-onv-foot="workspace"]').textContent), null, { timeout: 5000 }).catch(() => {});
  r = await page.evaluate(() => ({ side: document.querySelector('.orv-sb [data-onv-foot="workspace"]').textContent, h1: document.querySelector('#page-workspace h1').textContent, row: (document.querySelector('#page-workspace .cwp-ws.is-on') || {}).textContent }));
  const ren = CALLS.find((c) => c.m === 'PATCH' && c.p === '/api/workspaces/' + WS_BAKERY);
  check('B.8 rename is sent to the server and the new name shows everywhere (sidebar, title, list)', ren && ren.body.name === 'Bakery Brothers' && /Bakery Brothers/.test(r.side) && r.h1 === 'Bakery Brothers' && /Bakery Brothers/.test(r.row), { ren: ren && ren.body, r });
  WSNAME[WS_BAKERY] = 'Bakery Bros';

  // ── C. Team: members, roles, invitations, chat ──
  console.log('\nC. Team');
  await page.click('#page-workspace [data-cwp-tab="team"]');
  await page.waitForSelector('#page-workspace [data-cwp-invite]', { timeout: 8000 });
  r = await page.evaluate(() => ({ rows: Array.from(document.querySelectorAll('#page-workspace .cwp-row')).map((x) => x.textContent), selects: Array.from(document.querySelectorAll('#page-workspace [data-cwp-role]')).map((s) => s.getAttribute('data-cwp-role')), roleOpts: Array.from(document.querySelectorAll('#page-workspace [data-cwp-invite] select option')).map((o) => o.value) }));
  check('C.1 members: name, email, role and status; only others get a role menu', r.rows.length >= 2 && /Ann Owner/.test(r.rows[0]) && /cas@example\.invalid/.test(r.rows[1]) && /Active/.test(r.rows[1]) && r.selects.join() === 'u-cas', r);
  check('C.1b seats: “2 of 10 seats used” under the team (owner counted, from the server)', /^2 of 10 seats used$/.test(await page.evaluate(() => (document.querySelector('#page-workspace [data-cwp-seats]') || {}).textContent)));
  check('C.2 invite form offers Owner, Editor and Viewer', ['owner', 'editor', 'viewer'].every((x) => r.roleOpts.includes(x)), r.roleOpts);
  CALLS = [];
  await page.selectOption('#page-workspace [data-cwp-role="u-cas"]', 'viewer');
  await sleep(400);
  const rc = CALLS.find((c) => c.m === 'PATCH' && /\/members\/u-cas$/.test(c.p));
  check('C.3 changing a role sends it to the server for this workspace', rc && rc.body.role === 'viewer' && rc.p.includes(WS_BAKERY), rc);
  await page.waitForSelector('#page-workspace [data-cwp-invite] input[name="email"]');
  await page.fill('#page-workspace [data-cwp-invite] input[name="email"]', 'new.person@example.invalid');
  await page.selectOption('#page-workspace [data-cwp-invite] select', 'viewer');
  CALLS = [];
  await page.click('#page-workspace [data-cwp-invite] button[type="submit"]');
  await page.waitForSelector('#page-workspace .cwp-link', { timeout: 8000 });
  await sleep(300);
  const ic = CALLS.find((c) => c.m === 'POST' && /\/invitations$/.test(c.p));
  r = await page.evaluate(() => ({ link: document.querySelector('#page-workspace [data-cwp-linkin]').value, note: document.querySelector('#page-workspace .cwp-link').textContent, list: Array.from(document.querySelectorAll('#page-workspace [aria-label="Invitations"] .cwp-row')).map((x) => x.textContent) }));
  check('C.4 invitation sent with email + role', ic && ic.body.email === 'new.person@example.invalid' && ic.body.role === 'viewer', ic);
  check('C.5 email not available → says so honestly and gives the link to share', /could not be sent/.test(r.note) && /invite=/.test(r.link), r.note);
  check('C.6 the invitation is listed as waiting, with “not emailed”', r.list.length === 1 && /Waiting/.test(r.list[0]) && /Not emailed/.test(r.list[0]), r.list);
  await shot('ws-2-team');
  await page.fill('#page-workspace [data-cwp-invite] input[name="email"]', 'sent.person@example.invalid');
  await page.click('#page-workspace [data-cwp-invite] button[type="submit"]');
  await sleep(700);
  r = await page.evaluate(() => ({ link: !!document.querySelector('#page-workspace .cwp-link'), list: Array.from(document.querySelectorAll('#page-workspace [aria-label="Invitations"] .cwp-row')).map((x) => x.textContent) }));
  check('C.7 when the email went out: no link box, listed as “Email sent”', !r.link && /Email sent/.test(r.list[0] || ''), r);
  CALLS = [];
  await page.click('#page-workspace [data-cwp-revoke="inv1"]');
  await sleep(600);
  r = await page.evaluate(() => Array.from(document.querySelectorAll('#page-workspace [aria-label="Invitations"] .cwp-row')).map((x) => x.textContent));
  check('C.8 revoke: server called, shown as revoked', CALLS.some((c) => c.m === 'DELETE' && /\/invitations\/inv1$/.test(c.p)) && r.some((t) => /new\.person/.test(t) && /Revoked/.test(t)), r);
  // Supabase Realtime is replaced by a fake channel the test drives (no socket leaves the browser)
  await page.evaluate(() => {
    const RT = window.__rt = { subs: [], removed: 0, auto: true };
    const sb = window.SB || (window.SB = {});
    sb.channel = (name) => ({ name, hs: [], on(type, filter, fn) { this.hs.push({ type, filter, fn }); return this; }, subscribe(cb) { this.cb = cb; RT.subs.push(this); if (RT.auto) setTimeout(() => cb('SUBSCRIBED'), 50); return this; } });
    sb.removeChannel = () => { RT.removed++; };
  });
  await page.click('#page-workspace [data-cwp-tab="chat"]');
  await page.waitForSelector('#cwpChatList .cwp-msg', { timeout: 8000 });
  CALLS = [];
  await page.fill('#cwpChatIn', 'Campaign is live');
  await page.click('#page-workspace [data-cwp-chat] button[type="submit"]');
  await sleep(500);
  r = await page.evaluate(() => Array.from(document.querySelectorAll('#cwpChatList .cwp-msg')).map((x) => x.textContent));
  check('C.9 team chat: messages of this workspace, and sending one', r.length === 2 && /Welcome to the team/.test(r[0]) && /Campaign is live/.test(r[1]) && CALLS.some((c) => c.m === 'POST' && c.p === '/api/workspaces/' + WS_BAKERY + '/messages'), r);
  await sleep(200);
  r = await page.evaluate(() => { const c = window.__rt.subs[window.__rt.subs.length - 1] || {}; const h = (c.hs || [])[0] || {}; return { n: window.__rt.subs.length, type: h.type, f: h.filter, state: (document.getElementById('cwpChatState') || {}).textContent, mine: Array.from(document.querySelectorAll('#cwpChatList .cwp-msg')).map((x) => x.classList.contains('is-mine')), pending: /server is updated/i.test(document.getElementById('page-workspace').textContent) }; });
  check('C.10 realtime: one subscription to new messages of THIS workspace only; status says Live', r.n === 1 && r.type === 'postgres_changes' && r.f.table === 'workspace_messages' && r.f.event === 'INSERT' && r.f.filter === 'workspace_id=eq.' + WS_BAKERY && /Live/.test(r.state), r);
  check('C.11 own messages are set apart from others; no “once the server is updated” message', r.mine.join() === 'false,true' && !r.pending, r);
  MSGS.push({ id: 'm9', body: 'New price list is up', createdAt: iso(Date.now()), author: 'Cas', mine: false });
  CALLS = [];
  const t0 = Date.now();
  await page.evaluate(() => { const c = window.__rt.subs[window.__rt.subs.length - 1]; c.hs[0].fn({ eventType: 'INSERT', new: { id: 'm9' } }); });
  await page.waitForFunction(() => /New price list is up/.test(document.getElementById('cwpChatList').textContent), null, { timeout: 3000 }).catch(() => {});
  r = await page.evaluate(() => Array.from(document.querySelectorAll('#cwpChatList .cwp-msg')).map((x) => x.textContent));
  const got = CALLS.find((c) => c.m === 'GET' && c.p === '/api/workspaces/' + WS_BAKERY + '/messages');
  check('C.12 a colleague’s message appears at once on the realtime event (fetched through the server, no duplicates)', r.length === 3 && /New price list is up/.test(r[2]) && !!got && Date.now() - t0 < 3000, { r, calls: CALLS.slice(0, 4) });
  CALLS = [];
  await sleep(9000);
  check('C.13 no polling: nothing fetched while no message arrives (the 8-second timer is gone)', !CALLS.some((c) => /\/messages/.test(c.p)), CALLS.slice(0, 4));
  MSGS.push({ id: 'm10', body: 'Missed while offline', createdAt: iso(Date.now()), author: 'Cas', mine: false });
  await page.evaluate(() => { window.__rt.auto = false; const c = window.__rt.subs[window.__rt.subs.length - 1]; c.cb('CHANNEL_ERROR'); });
  await sleep(150);
  r = await page.evaluate(() => (document.getElementById('cwpChatState') || {}).textContent);
  check('C.14 connection drops → says so honestly, reconnecting automatically', /Connection lost/.test(r) && /reconnecting automatically/.test(r), r);
  await page.waitForFunction(() => window.__rt.subs.length === 2, null, { timeout: 5000 }).catch(() => {});
  await page.evaluate(() => { const c = window.__rt.subs[window.__rt.subs.length - 1]; if (c) c.cb('SUBSCRIBED'); });
  await page.waitForFunction(() => /Missed while offline/.test(document.getElementById('cwpChatList').textContent), null, { timeout: 3000 }).catch(() => {});
  r = await page.evaluate(() => ({ n: window.__rt.subs.length, removed: window.__rt.removed, state: document.getElementById('cwpChatState').textContent, list: document.getElementById('cwpChatList').textContent }));
  check('C.15 reconnects by itself (old channel removed), Live again, and fetches what was missed', r.n === 2 && r.removed >= 1 && /Live/.test(r.state) && /Missed while offline/.test(r.list), r);
  await shot('ws-3-chat');

  // ── L. Team seats: full, Flex, plan ended ──
  console.log('\nL. Team seats');
  const reopenTeam = async () => { await page.click('#page-workspace [data-cwp-tab="workspaces"]'); await sleep(150); await page.click('#page-workspace [data-cwp-tab="team"]'); await page.waitForSelector('#page-workspace [data-cwp-seats]', { timeout: 8000 }); await sleep(250); };
  const teamView = () => page.evaluate(() => { const f = document.querySelector('#page-workspace [data-cwp-invite]'); const full = document.querySelector('#page-workspace [data-cwp-full]'); return { seats: (document.querySelector('#page-workspace [data-cwp-seats]') || {}).textContent, form: !!f && !f.hidden, full: full ? full.textContent : null, plans: !!(full && full.querySelector('[data-cwp-plans]')) }; });
  await page.evaluate(() => { window.__toasts = []; const t = window.toast; window.toast = function (m, k) { window.__toasts.push(String(m)); if (t) return t.apply(this, arguments); }; });
  SEATS = { max: 10, members: 9, pending: 0, used: 9, available: 1, active: true, planId: 'monthly', planName: 'Monthly' };
  INVITE_FULL = { max: 10, members: 9, pending: 1, used: 10, available: 0, active: true, planId: 'monthly', planName: 'Monthly' };
  await reopenTeam();
  r = await teamView();
  check('L.1 one seat left: “9 of 10 seats used”, invite form available', r.seats === '9 of 10 seats used' && r.form && !r.full, r);
  await page.fill('#page-workspace [data-cwp-invite] input[name="email"]', 'late.person@example.invalid');
  await page.click('#page-workspace [data-cwp-invite] button[type="submit"]');
  await sleep(600);
  r = Object.assign(await teamView(), { toasts: await page.evaluate(() => window.__toasts) });
  check('L.2 someone took the last seat meanwhile: the server’s refusal is shown, the count updates and the form closes', r.toasts.some((t) => /All 10 seats/.test(t)) && /^10 of 10 seats used/.test(r.seats) && !r.form && /All 10 seats are taken/.test(r.full || ''), r);
  INVITE_FULL = null;
  SEATS = { max: 1, members: 1, pending: 0, used: 1, available: 0, active: true, planId: 'flex', planName: 'Flex' };
  await reopenTeam();
  r = await teamView();
  check('L.3 Flex: “1 of 1 seats used”, no invite form, says Flex is for one person + See plans', r.seats === '1 of 1 seats used' && !r.form && /Flex plan is for one person/.test(r.full || '') && r.plans, r);
  SEATS = { max: 0, members: 4, pending: 0, used: 4, available: 0, active: false, planId: 'monthly', planName: 'Monthly' };
  await reopenTeam();
  r = await teamView();
  check('L.4 plan ended: people stay listed, says nobody is removed, inviting waits for a renewal', /4 people · the owner’s plan has ended/.test(r.seats) && !r.form && /keeps their seat/.test(r.full || '') && /Extend your plan/.test(r.full || ''), r);
  SEATS = { max: 1, members: 4, pending: 0, used: 4, available: 0, active: true, planId: 'flex', planName: 'Flex' };
  await reopenTeam();
  r = await teamView();
  check('L.5 more people than the plan allows (after a change): “4 of 1”, nobody removed, no inviting', r.seats === '4 of 1 seats used' && !r.form && !!r.full, r);
  await shot('ws-8-seats');
  SEATS = null;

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
  await openWorkspacePage('team');
  await page.waitForSelector('#page-workspace .cwp-row', { timeout: 8000 });
  r = await page.evaluate(() => ({ form: !!document.querySelector('#page-workspace [data-cwp-invite]'), selects: document.querySelectorAll('#page-workspace [data-cwp-role]').length, note: document.getElementById('page-workspace').textContent }));
  check('F.2 a viewer can’t invite or change roles (no form, no role menus, told why)', !r.form && r.selects === 0 && /Only an owner/.test(r.note), r);
  await page.click('#page-workspace [data-cwp-tab="workspaces"]');
  r = await page.evaluate(() => !!document.querySelector('#page-workspace [data-cwp-rename="ws-viewonly"]'));
  check('F.3 … and can’t rename it', r === false);

  // ── G. Back to own business; separation holds ──
  console.log('\nG. Back to the own business');
  await switchVia(WS_OWN);
  r = await page.evaluate(() => JSON.parse(localStorage.getItem('oriven_campaigns_11111111-2222-4333-8444-5555555555aa') || 'null'));
  check('G.1 the own business’s campaigns are back, Bakery’s are not there', Array.isArray(r) && r.length === 1 && r[0].id === 'own-1', r);
  check('G.2 no workspace header again', apiCalls().slice(-5).every((c) => c.ws === null));
  await ctx.close();

  // ── H. Invitation link ──
  console.log('\nH. Accepting an invitation link');
  CALLS = [];
  ({ page, ctx } = await open(UA, null, '/app?invite=TOKEN_inv_abcdefghijklmnopqrstuvwxyz0123'));
  r = await page.evaluate(() => ({ url: location.search, kept: JSON.parse(Storage.prototype.getItem.call(localStorage, 'camo_ws_invite') || 'null') }));
  check('H.1 the token is taken out of the address and kept through sign-in', !/invite=/.test(r.url) && r.kept && r.kept.t === 'TOKEN_inv_abcdefghijklmnopqrstuvwxyz0123', r);
  await page.waitForSelector('.cws-modal--top', { timeout: 10000 });
  r = await page.evaluate(() => document.querySelector('.cws-modal--top').textContent);
  check('H.2 after sign-in: “Join Bakery Bros?” with the role', /Join Bakery Bros/.test(r) && /Editor/.test(r), r);
  await shot('ws-6-invite');
  await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded' }), page.click('.cws-modal--top [data-ok]')]);
  await ready(page);
  const acc = CALLS.find((c) => c.p === '/api/invitations/accept');
  r = await page.evaluate(() => ({ id: window.camoWorkspaces.id(), kept: Storage.prototype.getItem.call(localStorage, 'camo_ws_invite') }));
  check('H.3 accepting sends the token and opens the workspace; the token is forgotten', acc && acc.body.token === 'TOKEN_inv_abcdefghijklmnopqrstuvwxyz0123' && r.id === WS_BAKERY && r.kept === null, { acc, r });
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
  await openWorkspacePage();
  await sleep(300);
  r = await page.evaluate(() => ({ head: document.querySelector('#page-workspace header p').textContent, rows: Array.from(document.querySelectorAll('#page-workspace .cwp-ws')).map((x) => x.textContent), add: !!document.querySelector('#page-workspace [data-cwp-new]'), plans: !!document.querySelector('#page-workspace [data-cwp-plans]') }));
  check('K.4 the page says whose workspace it is and who pays', /You’re an editor in Bea’s workspace\. Bea’s plan and credits pay for what you do here\./.test(r.head), r.head);
  check('K.5 own workspace: “Needs your own plan” + Choose a plan; no “New workspace” button', r.rows.some((t) => /Max Studio/.test(t) && /Needs your own plan/.test(t)) && r.rows.some((t) => /Bakery Bros/.test(t) && /Bea’s workspace/.test(t)) && r.plans && !r.add, r);
  await shot('ws-7-team-member');
  await ctx.close();
  TEAM = false;

  check('J.1 no page errors', errors.length === 0, errors.slice(0, 5));
  await browser.close(); server.close();
  console.log('\n' + (pass + fail) + ' checks run, ' + pass + ' passed, ' + fail + ' failed.');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('CRASH', e); process.exit(1); });
