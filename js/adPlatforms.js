/* ════════════════════════════════════════════════════════════════
   Ad Platforms (#bizPanelConnections): one compact card per platform and
   the step-by-step choice of what CAMO advertises with.

   The server is the source of truth: every card is drawn from
   /api/{platform}/status (the user's own `integrations` row) and every
   choice is saved there (/api/{platform}/active-*), checked by the server
   against what the user's own login can reach. Nothing is kept in
   localStorage except "skip this optional step" (a display preference).

   Steps follow each platform's real API structure (no invented steps):
     Google     ad account (customer; Manager accounts can't run campaigns)
     Meta       ad account → Facebook Page → Pixel (optional, per ad account)
     TikTok     advertiser account → identity (listed per advertiser)
     Pinterest  ad account
     Snapchat   ad account → Public Profile ID (optional, typed in: Snap's
                Public Profile list API is allow-listed)
     ChatGPT    API key (no OAuth: OpenAI's Ads API uses one key per ad
                account, made in Ads Manager → Settings → API keys). The key
                is posted once to /api/chatgpt/connect and never comes back.
   Only the current step is open; finished steps show as one summary line
   with "Change". A changed ad account clears what belongs to it (server).

   Saved choices are re-checked against the platform's live lists once per
   visit: one that is no longer accessible (deleted, access removed) is
   flagged and its step reopens. An expired or revoked login shows
   "Reconnect required"; the saved choices stay and come back after the
   user reconnects. Tokens never reach this file.

   Public functions kept for the rest of the app: initIntegrations,
   conSetActive, conSetActivePage, _conFetchStatus, _conApplyCard,
   conSaveSnapProfile (conConnect / conDisconnect stay in app.html).
   ════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var ORDER = ['google', 'meta', 'tiktok', 'pinterest', 'snapchat', 'chatgpt'];
  var CAP = { google: 'Google', meta: 'Meta', tiktok: 'Tiktok', pinterest: 'Pinterest', snapchat: 'Snapchat', chatgpt: 'Chatgpt' };
  var NAME = { google: 'Google Ads', meta: 'Meta Ads', tiktok: 'TikTok Ads', pinterest: 'Pinterest Ads', snapchat: 'Snapchat Ads', chatgpt: 'ChatGPT Ads' };
  var SHORT = { google: 'Google', meta: 'Meta', tiktok: 'TikTok', pinterest: 'Pinterest', snapchat: 'Snapchat', chatgpt: 'ChatGPT' };
  var LOGO = {
    google: '<svg viewBox="0 0 20 20" fill="none" width="20" height="20" aria-hidden="true"><path d="M18.2 10.1c0-.6 0-1.2-.1-1.7H10v3.2h4.6a3.9 3.9 0 0 1-1.7 2.6v2.1h2.8c1.6-1.5 2.5-3.7 2.5-6.2z" fill="#4285F4"/><path d="M10 18.6c2.3 0 4.3-.8 5.7-2.1l-2.8-2.2c-.8.5-1.7.8-2.9.8-2.2 0-4.1-1.5-4.8-3.6H2.4v2.2A8.6 8.6 0 0 0 10 18.6z" fill="#269B62"/><path d="M5.2 11.5a5.2 5.2 0 0 1 0-3.3V6H2.4a8.6 8.6 0 0 0 0 7.7l2.8-2.2z" fill="#C77716"/><path d="M10 4.6c1.3 0 2.4.4 3.3 1.3l2.5-2.5A8.6 8.6 0 0 0 10 1.4 8.6 8.6 0 0 0 2.4 6l2.8 2.2C5.9 6.1 7.8 4.6 10 4.6z" fill="#EA4335"/></svg>',
    meta: '<svg viewBox="0 0 20 20" fill="none" width="20" height="20" aria-hidden="true"><rect width="20" height="20" rx="5" fill="#1877F2"/><path d="M13.5 10a3.5 3.5 0 1 0-7 0c0 1.7 1.2 3.2 2.8 3.5v-2.4H7.9V10h1.4V8.9c0-.8.5-1.3 1.3-1.3l.9.1v1.2H11c-.4 0-.5.2-.5.5V10h1.1l-.2 1.1H10.5v2.4c1.6-.3 3-1.8 3-3.5z" fill="white"/></svg>',
    tiktok: '<svg viewBox="0 0 20 20" fill="none" width="20" height="20" aria-hidden="true"><path d="M13.3 5.8h-1.5v6.1a1.25 1.25 0 1 1-1.8-1.1V9.3a3.75 3.75 0 1 0 3.3 3.7V8.3c.5.4 1.2.6 1.9.6V7.4c-.9 0-1.9-.7-1.9-.7z" fill="white"/></svg>',
    pinterest: '<svg viewBox="0 0 24 24" fill="none" width="20" height="20" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12c0 4.24 2.66 7.86 6.4 9.27-.09-.79-.17-2 .04-2.86.19-.78 1.23-4.96 1.23-4.96s-.31-.63-.31-1.55c0-1.45.84-2.54 1.89-2.54.89 0 1.32.67 1.32 1.47 0 .9-.57 2.24-.87 3.48-.25 1.04.52 1.89 1.54 1.89 1.85 0 3.09-2.38 3.09-5.2 0-2.14-1.44-3.75-4.07-3.75-2.97 0-4.82 2.22-4.82 4.7 0 .85.25 1.46.64 1.92.18.21.2.3.14.55-.05.19-.16.65-.21.83-.07.27-.28.37-.52.27-1.44-.59-2.11-2.16-2.11-3.93 0-2.92 2.46-6.43 7.35-6.43 3.93 0 6.51 2.84 6.51 5.9 0 4.04-2.24 7.06-5.55 7.06-1.11 0-2.16-.6-2.51-1.28l-.7 2.71c-.21.85-.62 1.9-.94 2.57.71.21 1.45.32 2.22.32 5.52 0 10-4.48 10-10S17.52 2 12 2z" fill="white"/></svg>',
    snapchat: '<svg viewBox="0 0 20 20" fill="none" width="20" height="20" aria-hidden="true"><path d="M10 3.6c2.2 0 3.7 1.6 3.7 3.8v1.8l1.3.35-.95.95c.5 1.1 1.45 1.8 2.3 2.15-.75.65-1.9.7-2.55.95-.35.7-1 1.35-3.8 1.35s-3.45-.65-3.8-1.35c-.65-.25-1.8-.3-2.55-.95.85-.35 1.8-1.05 2.3-2.15l-.95-.95 1.3-.35V7.4c0-2.2 1.5-3.8 3.7-3.8z" fill="#fff" stroke="#111" stroke-width=".9" stroke-linejoin="round"/></svg>',
    // A neutral chat-bubble mark (not OpenAI's logo).
    chatgpt: '<svg viewBox="0 0 24 24" fill="none" width="20" height="20" aria-hidden="true"><path fill="#fff" d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z"/></svg>'
  };

  // The real steps per platform (see the header).
  var STEPS = {
    google:    [{ key: 'account', label: 'Ad account' }],
    meta:      [{ key: 'account', label: 'Ad account' }, { key: 'page', label: 'Facebook Page', noun: 'Facebook Page' }, { key: 'pixel', label: 'Pixel', optional: true }],
    tiktok:    [{ key: 'account', label: 'Advertiser account' }, { key: 'identity', label: 'Identity' }],
    pinterest: [{ key: 'account', label: 'Ad account' }],
    snapchat:  [{ key: 'account', label: 'Ad account' }, { key: 'profile', label: 'Public Profile', noun: 'Public Profile', optional: true }],
    chatgpt:   [{ key: 'account', label: 'Ad account' }]
  };

  // ── state ──
  // S[p] = { phase: 'loading'|'off'|'on'|'reauth'|'unknown'|'unavailable',
  //          d: status body, lists: { account|page|pixel|identity: {items, error, loading, live} },
  //          missing: {}, editing: step key or null, busy: key or null, gen }
  var S = {};
  function blank() { return { phase: 'loading', d: null, lists: {}, missing: {}, editing: null, busy: null, gen: 0, liveLoaded: {} }; }
  ORDER.forEach(function (p) { S[p] = blank(); });

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function tr(key, fallback) { if (typeof window.t === 'function') { var v = window.t(key); if (v && v !== key) return v; } return fallback; }
  function toastMsg(m, kind) { if (typeof window.toast === 'function') window.toast(m, kind); }
  function api(path, opts) { return typeof window.apiFetch === 'function' ? window.apiFetch(path, opts) : Promise.reject(new Error('apiFetch missing')); }
  function uid() { var u = window._currentUser; return (u && u.id) || 'anon'; }

  // Optional steps the user chose to skip (display preference only).
  function skipKey(p, step) { return 'orv_adp_skip_' + uid() + '_' + p + '_' + step; }
  function isSkipped(p, step) { try { return localStorage.getItem(skipKey(p, step)) === '1'; } catch (_) { return false; } }
  function setSkipped(p, step, on) { try { if (on) localStorage.setItem(skipKey(p, step), '1'); else localStorage.removeItem(skipKey(p, step)); } catch (_) {} }

  // A plain-language message for a failed request; 401 means "reconnect".
  function failText(p, r, what) {
    var st = r && r.status;
    var server = r && r.data && r.data.error;
    if (st === 401) return p === 'chatgpt' ? (server || 'ChatGPT Ads no longer accepts this API key. Paste a new key.') : SHORT[p] + ' no longer accepts CAMO’s access. Reconnect to continue.';
    if (st === 429) return SHORT[p] + ' is limiting requests right now. Try again in a minute.';
    if (st === 403) return server || ('CAMO doesn’t have permission to read your ' + what + '. Reconnect and approve all requested permissions.');
    if (st === 404) return server || (NAME[p] + ' isn’t connected.');
    if (!st) return 'Couldn’t reach CAMO. Check your connection and try again.';
    if (st >= 500) return server && !/^Internal|^Database/.test(server) ? server : ('Couldn’t load your ' + what + ' from ' + SHORT[p] + ' right now. Try again.');
    return server || ('Couldn’t load your ' + what + '.');
  }

  // ── reading the status bodies ──
  function accountsOf(p, d) {
    if (!d) return [];
    var raw = p === 'google' ? d.google_ads_accounts : p === 'meta' ? d.meta_ads_accounts : p === 'tiktok' ? d.tiktok_ads_accounts : p === 'pinterest' ? d.pinterest_ads_accounts : p === 'chatgpt' ? d.chatgpt_ads_accounts : d.snapchat_ads_accounts;
    return normAccounts(p, raw);
  }
  function normAccounts(p, raw) {
    return (Array.isArray(raw) ? raw : []).map(function (a) {
      if (p === 'google') {
        var gid = String(a.customer_id || a.account_id || '').replace(/-/g, '');
        var sub = 'Customer ID ' + gid + (a.is_manager ? ' · Manager account' : '') + (a.status && a.status !== 'ENABLED' && a.status !== 'UNKNOWN' ? ' · ' + a.status : '');
        return { id: gid, name: a.name || a.account_name || gid, sub: sub, disabled: a.is_manager ? 'Manager accounts can’t run campaigns. Choose a client account.' : null };
      }
      if (p === 'meta') return { id: String(a.account_id || ''), name: a.account_name || a.account_id, sub: String(a.account_id || '').replace(/^act_/, 'Account ') + (a.currency ? ' · ' + a.currency : '') + (a.status === 2 ? ' · Disabled' : '') };
      if (p === 'tiktok') return { id: String(a.account_id || ''), name: a.account_name || a.account_id, sub: 'Advertiser ID ' + a.account_id + (a.currency ? ' · ' + a.currency : '') };
      if (p === 'pinterest') return { id: String(a.id || ''), name: a.name || a.id, sub: 'Ad account ' + a.id + (a.currency ? ' · ' + a.currency : '') };
      if (p === 'chatgpt') return { id: String(a.id || ''), name: a.name || a.id, sub: 'Ad account ' + a.id + (a.currency ? ' · ' + a.currency : '') + (a.status && a.status !== 'active' ? ' · ' + a.status : '') };
      return { id: String(a.id || ''), name: a.name || a.id, sub: (a.organization_name ? a.organization_name + ' · ' : '') + (a.currency || '') + (a.status && a.status !== 'ACTIVE' ? ' · ' + a.status : '') };
    }).filter(function (a) { return a.id; });
  }
  function activeAccountId(p, d) {
    var a = d && d.active_ad_account;
    if (!a || !a.account_id) return null;
    return p === 'google' ? String(a.account_id).replace(/-/g, '') : String(a.account_id);
  }
  function selection(p, key) {
    var d = S[p].d || {};
    if (key === 'account') { var a = d.active_ad_account; return a && a.account_id ? { id: activeAccountId(p, d), name: a.account_name || a.account_id, manager: !!a.is_manager } : null; }
    if (key === 'page') { var pg = d.active_page; return pg && pg.page_id ? { id: String(pg.page_id), name: pg.page_name || pg.page_id } : null; }
    if (key === 'pixel') { var px = d.active_pixel; return px && px.pixel_id ? { id: String(px.pixel_id), name: px.pixel_name || px.pixel_id } : null; }
    if (key === 'identity') { var idn = d.active_identity; return idn && idn.identity_id ? { id: String(idn.identity_id), name: idn.display_name || idn.identity_id, type: idn.identity_type } : null; }
    if (key === 'profile') { var aa = d.active_ad_account; return aa && aa.profile_id ? { id: aa.profile_id, name: aa.profile_id } : null; }
    return null;
  }
  function stepDone(p, key) {
    var sel = selection(p, key);
    if (!sel) return false;
    if (S[p].missing[key]) return false;
    if (p === 'google' && key === 'account' && sel.manager) return false;
    return true;
  }
  // The open step: an explicit "Change", else the first unfinished required
  // step, else the first unfinished optional step not skipped, else none.
  function currentStep(p) {
    var st = S[p];
    if (st.editing) return st.editing;
    var steps = STEPS[p];
    for (var i = 0; i < steps.length; i++) {
      if (!steps[i].optional && !stepDone(p, steps[i].key)) return steps[i].key;
    }
    for (var j = 0; j < steps.length; j++) {
      if (steps[j].optional && !stepDone(p, steps[j].key) && !isSkipped(p, steps[j].key)) return steps[j].key;
    }
    return null;
  }
  function isReady(p) { return STEPS[p].every(function (s) { return s.optional || stepDone(p, s.key); }); }
  function stepIndex(p, key) { for (var i = 0; i < STEPS[p].length; i++) if (STEPS[p][i].key === key) return i; return -1; }
  function stepDef(p, key) { return STEPS[p][stepIndex(p, key)]; }

  // ── keeping the rest of the app in sync ──
  function publish(p) {
    var st = S[p], d = st.d || {};
    var connected = st.phase === 'on' || st.phase === 'reauth' ? (st.phase === 'on') : st.phase === 'off' ? false : null;
    if (!window._orvPlatformData) window._orvPlatformData = {};
    if (!window._orvPlatformData[p]) window._orvPlatformData[p] = { connected: false };
    window._orvPlatformData[p].connected = connected === true;
    if (typeof window._orvSetConn === 'function') window._orvSetConn(p, connected);
    if (p === 'google') window._gadsConnected = connected === true;
    if (p === 'meta') window._metaConnected = connected === true;
    if (p === 'tiktok') window._tiktokConnected = connected === true;
    var act = (st.phase === 'on' || st.phase === 'reauth') ? (d.active_ad_account || null) : null;
    if (p === 'google') window._activeAdAccount = act;
    if (p === 'meta') { window._activeMetaAccount = act; window._activeMetaPage = (st.phase === 'on' || st.phase === 'reauth') ? (d.active_page || null) : null; }
    if (p === 'tiktok') window._activeTadsAccount = act;
    if (p === 'pinterest') window._activePinAccount = act;
    if (p === 'snapchat') window._activeSnapAccount = act;
    if (p === 'chatgpt') window._activeChatgptAccount = act;
  }
  function invalidate(p) {
    if (window.orvSpec && window.orvSpec.invalidatePlatform) { try { window.orvSpec.invalidatePlatform(p); } catch (_) {} }
    if (window.orvWorkspace && window.orvWorkspace._clearApiCache) { try { window.orvWorkspace._clearApiCache(); } catch (_) {} }
  }

  // ── loading ──
  var STATUS_EP = { google: '/api/google/status', meta: '/api/meta/status', tiktok: '/api/tiktok/status', pinterest: '/api/pinterest/status', snapchat: '/api/snapchat/status', chatgpt: '/api/chatgpt/status' };
  function fetchStatus(p, opts) {
    opts = opts || {};
    var st = S[p];
    var gen = ++st.gen;
    if (!opts.quiet && !st.d) { st.phase = 'loading'; render(p); }
    return api(STATUS_EP[p]).then(function (r) {
      if (gen !== st.gen) return;
      if (!r.ok || !r.data) {
        // The check itself failed: say so, never "not connected".
        st.phase = 'unknown'; st.statusError = failText(p, r, 'connection');
        if (r.status === 401) st.statusError = 'Your CAMO session has ended. Sign in again.';
        publish(p); render(p); return;
      }
      var d = r.data;
      st.d = d;
      if (p === 'snapchat' && d.configured === false) { st.phase = 'unavailable'; publish(p); render(p); return; }
      // Google Ads is closed for new logins while Google reviews CAMO's app.
      if (p === 'google' && !d.connected && d.connect_available === false && !d.reauth_required) { st.phase = 'unavailable'; publish(p); render(p); return; }
      if (d.reauth_required || (d.connected === false && (d.status === 'expired' || d.status === 'disconnected'))) st.phase = 'reauth';
      else if (d.connected) st.phase = 'on';
      else { st.phase = 'off'; st.lists = {}; st.missing = {}; st.editing = null; st.liveLoaded = {}; }
      // Accounts the status already carries (stored at the last discovery).
      if (st.phase === 'on' && !(st.lists.account && st.lists.account.live)) st.lists.account = { items: accountsOf(p, d), error: errorFromStatus(p, d), loading: false, live: false };
      publish(p); render(p);
      if (st.phase === 'on') revalidate(p);
    }).catch(function () {
      if (gen !== st.gen) return;
      st.phase = 'unknown'; st.statusError = 'Couldn’t reach CAMO. Check your connection and try again.';
      publish(p); render(p);
    });
  }
  function errorFromStatus(p, d) {
    var s = d && (d.google_ads_accounts_status || d.pinterest_ads_accounts_status || d.snapchat_ads_accounts_status);
    return s && s.message ? s.message : null;
  }
  // Pages for the selected ad account (server: owned by / shared with the
  // account's Business, or the login's own Pages for a personal account).
  function normPages(raw, biz) {
    var bn = biz && biz.name ? biz.name : 'the ad account’s Business';
    var REL = { owned: 'Owned by ' + bn, shared: 'Shared with ' + bn + ' (partner access)', personal: 'A Page you can advertise for', unverified: 'Link to this ad account not confirmed' };
    return (Array.isArray(raw) ? raw : []).map(function (pg) {
      return { id: String(pg.page_id || ''), name: pg.page_name || pg.page_id, sub: (REL[pg.relation] ? REL[pg.relation] + ' · ' : '') + 'Page ID ' + pg.page_id, disabled: pg.usable === false ? (pg.reason || 'Your login can’t advertise for this Page.') : null, relation: pg.relation };
    }).filter(function (x) { return x.id; });
  }

  // Once per visit: read the live lists so a deleted / no longer shared
  // asset is caught, then the lists the open step needs.
  function revalidate(p) {
    var st = S[p];
    if (!st.liveLoaded.account) { st.liveLoaded.account = true; loadList(p, 'account'); }
    if (p === 'meta') {
      if (selection(p, 'account') && !st.liveLoaded.page) { st.liveLoaded.page = true; loadList(p, 'page'); }
      if (selection(p, 'account') && !st.liveLoaded.pixel) { st.liveLoaded.pixel = true; loadList(p, 'pixel'); }
    }
    if (p === 'tiktok' && selection(p, 'account') && !st.liveLoaded.identity) { st.liveLoaded.identity = true; loadList(p, 'identity'); }
  }
  var LIST_EP = {
    account: { google: '/api/google/accounts', meta: '/api/meta/accounts', tiktok: '/api/tiktok/accounts', pinterest: '/api/pinterest/accounts', snapchat: '/api/snapchat/accounts', chatgpt: '/api/chatgpt/accounts' },
    page: { meta: '/api/meta/pages' }, pixel: { meta: '/api/meta/pixels' }, identity: { tiktok: '/api/tiktok/identities' }
  };
  var LIST_WHAT = { account: 'ad accounts', page: 'Facebook Pages', pixel: 'Pixels', identity: 'TikTok identities' };
  function loadList(p, key) {
    var st = S[p], ep = LIST_EP[key] && LIST_EP[key][p];
    if (!ep) return Promise.resolve();
    var prev = st.lists[key] || { items: [] };
    st.lists[key] = { items: prev.items || [], error: null, loading: true, live: prev.live };
    var gen = st.gen;
    render(p);
    return api(ep).then(function (r) {
      if (gen !== st.gen && key !== 'account') { /* status re-read meanwhile; still apply the list */ }
      if (!r.ok || !r.data) {
        if (r.status === 401) { st.phase = 'reauth'; st.reauthReason = failText(p, r, LIST_WHAT[key]); publish(p); }
        st.lists[key] = { items: prev.items || [], error: failText(p, r, LIST_WHAT[key]), loading: false, live: false };
        render(p); return;
      }
      var items, err = r.data.error || null;
      if (key === 'account') items = normAccounts(p, r.data.accounts);
      else if (key === 'page') items = normPages(r.data.pages, r.data.business);
      else if (key === 'pixel') items = (r.data.pixels || []).map(function (px) { var rel = px.relation === 'owned' ? 'This ad account’s Pixel · ' : px.relation === 'shared' ? 'Shared with this ad account · ' : px.relation === 'business' ? 'Owned by ' + (px.owner_business_name || 'a Business') + ', shared with this ad account · ' : ''; return { id: String(px.pixel_id), name: px.pixel_name || px.pixel_id, sub: rel + 'ID ' + px.pixel_id + (px.last_fired_time ? ' · last event ' + String(px.last_fired_time).slice(0, 10) : ' · no events yet') }; });
      else items = (r.data.identities || []).map(function (i) { return { id: String(i.identity_id), name: i.display_name || i.identity_id, sub: identityType(i.identity_type), type: i.identity_type }; });
      st.lists[key] = { items: items, error: err && !items.length ? (typeof err === 'string' ? err : 'Couldn’t load your ' + LIST_WHAT[key] + '.') : null, loading: false, live: true, note: r.data.note || null, business: r.data.business || null, basis: r.data.basis || null };
      // Is the saved choice still on the live list?
      // Only a real list answer can prove a saved choice is gone.
      var sel = selection(p, key);
      var listKey = { account: 'accounts', page: 'pages', pixel: 'pixels', identity: 'identities' }[key];
      if (key === 'pixel') st.missing.pixel = !!r.data.active_pixel_missing;
      else if (key === 'page') st.missing.page = !!r.data.active_page_missing;
      else if (sel && !err && Array.isArray(r.data[listKey])) st.missing[key] = !items.some(function (x) { return x.id === sel.id; });
      if (key === 'account' && st.missing.account === false && p === 'meta' && !st.liveLoaded.pixel && selection(p, 'account')) { st.liveLoaded.pixel = true; loadList(p, 'pixel'); }
      render(p);
    }).catch(function () {
      st.lists[key] = { items: prev.items || [], error: 'Couldn’t reach CAMO. Check your connection and try again.', loading: false, live: false };
      render(p);
    });
  }
  function identityType(t) {
    return { BC_AUTH_TT: 'TikTok account authorized in Business Center', TT_USER: 'TikTok account', AUTH_CODE: 'Authorized TikTok account', CUSTOMIZED_USER: 'Custom identity' }[t] || (t || 'Identity');
  }

  // ── saving a choice ──
  function choose(p, key, id) {
    var st = S[p];
    if (st.busy) return;
    var item = ((st.lists[key] || {}).items || []).filter(function (x) { return x.id === id; })[0];
    if (!item) return;
    var path, body;
    if (key === 'account') {
      path = '/api/' + p + '/active-account';
      body = p === 'tiktok' ? { advertiser_id: id } : { account_id: id };
    } else if (key === 'page') { path = '/api/meta/active-page'; body = { page_id: id }; }
    else if (key === 'pixel') { path = '/api/meta/active-pixel'; body = { pixel_id: id }; }
    else if (key === 'identity') { path = '/api/tiktok/active-identity'; body = { identity_id: id, identity_type: item.type }; }
    st.busy = key + ':' + id; render(p);
    return api(path, { method: 'POST', body: JSON.stringify(body) }).then(function (r) {
      st.busy = null;
      if (!r.ok) {
        if (r.status === 401) { st.phase = 'reauth'; st.reauthReason = failText(p, r, LIST_WHAT[key]); publish(p); render(p); return; }
        toastMsg((r.data && r.data.error) || ('Couldn’t save your ' + stepDef(p, key).label.toLowerCase() + '. Try again.'), 'err');
        render(p); return;
      }
      // Saved on the server: re-read the status (the server decides what
      // was reset), then open the next step.
      st.editing = null; st.missing[key] = false;
      if (key === 'account') { st.missing = {}; st.liveLoaded.page = false; st.liveLoaded.pixel = false; st.liveLoaded.identity = false; delete st.lists.page; delete st.lists.pixel; delete st.lists.identity; }
      var resets = [];
      if (r.data && r.data.page_reset) resets.push('the Facebook Page isn’t linked to this ad account');
      if (r.data && r.data.pixel_reset) resets.push('the Pixel belonged to the previous ad account');
      if (r.data && r.data.identity_reset) resets.push('the identity belonged to the previous advertiser');
      if (key === 'pixel') setSkipped(p, 'pixel', false);
      invalidate(p);
      toastMsg(stepDef(p, key).label + ' saved: ' + item.name + (resets.length ? '. Choose again: ' + resets.join('; ') + '.' : ''), 'ok');
      return fetchStatus(p, { quiet: true });
    }).catch(function () { st.busy = null; render(p); toastMsg('Network error. Nothing was changed. Try again.', 'err'); });
  }
  function saveProfile(p) {
    var st = S[p];
    var input = document.getElementById('adpSnapProfile');
    if (!input || st.busy) return;
    var val = input.value.trim();
    st.busy = 'profile'; render(p, true);
    api('/api/snapchat/public-profile', { method: 'POST', body: JSON.stringify({ profile_id: val }) }).then(function (r) {
      st.busy = null;
      if (!r.ok) { st.profileError = (r.data && r.data.error) || 'Couldn’t save the Public Profile. Try again.'; st.profileDraft = val; render(p); return; }
      st.profileError = null; st.profileDraft = null; st.editing = null;
      setSkipped(p, 'profile', false);
      invalidate(p);
      toastMsg(val ? 'Public Profile saved' : 'Public Profile removed', 'ok');
      fetchStatus(p, { quiet: true });
    }).catch(function () { st.busy = null; st.profileDraft = val; st.profileError = 'Network error. Nothing was changed.'; render(p); });
  }

  // ── drawing ──
  function pill(p) {
    var st = S[p];
    var map = {
      loading: ['is-loading', 'Checking…'],
      off: ['is-off', tr('conNotConnected', 'Not connected')],
      on: isReady(p) ? ['is-on', tr('conStatusConnected', 'Connected')] : ['is-setup', 'Setup needed'],
      reauth: ['is-warn', 'Reconnect required'],
      unknown: ['is-off', 'Status unavailable'],
      unavailable: ['is-off', 'Not available yet']
    };
    var m = map[st.phase] || map.loading;
    return '<span class="adp-pill ' + m[0] + '" id="conStatus' + CAP[p] + '"><span class="adp-pill__dot" aria-hidden="true"></span>' + esc(m[1]) + '</span>';
  }
  function headSub(p) {
    var st = S[p], d = st.d || {};
    if (st.phase === 'on' || st.phase === 'reauth') {
      var who = p === 'google' ? d.google_email : p === 'meta' ? d.meta_user_name : p === 'tiktok' ? d.tiktok_display_name : null;
      return who ? 'Signed in as ' + who : 'Connected';
    }
    if (st.phase === 'off') return '';
    if (st.phase === 'unavailable') return 'Not available yet';
    return '';
  }
  function summaryRow(p, key, opts) {
    opts = opts || {};
    var def = stepDef(p, key), sel = selection(p, key), st = S[p];
    var val, cls = '';
    if (st.missing[key] && sel) { val = esc(sel.name) + ' <em class="adp-warn">No longer accessible</em>'; cls = ' is-missing'; }
    else if (sel) { val = esc(sel.name); cls = ' is-set'; }
    else if (def.optional && isSkipped(p, key)) val = '<span class="adp-muted">Skipped (optional)</span>';
    else val = '<span class="adp-muted">Not chosen</span>';
    var change = opts.readonly ? '' : '<button type="button" class="adp-link" data-adp="edit" data-p="' + p + '" data-step="' + key + '">' + (sel || isSkipped(p, key) ? 'Change' : 'Choose') + '</button>';
    var det = sel && cls === ' is-set' ? sumDetail(p, key, sel) : '';
    return '<div class="adp-sum' + cls + '"><span class="adp-sum__k">' + esc(def.label) + '</span><span class="adp-sum__v"><span class="adp-sum__n">' + val + '</span>' + (det ? '<span class="adp-sum__d">' + esc(det) + '</span>' : '') + '</span>' + change + '</div>';
  }
  // One quiet detail line under a saved choice: the ID (and currency / how
  // a Page belongs), taken from the live list when it is there.
  function sumDetail(p, key, sel) {
    var d = S[p].d || {};
    var item = ((S[p].lists[key] || {}).items || []).filter(function (x) { return x.id === sel.id; })[0];
    if (key === 'page') {
      var rel = (d.active_page && d.active_page.relation) || (item && item.relation);
      var how = { owned: 'Owned by the ad account’s Business', shared: 'Shared with the ad account’s Business', personal: 'Your Page', unverified: 'Link not confirmed by Meta' }[rel];
      return (how ? how + ' · ' : '') + 'ID ' + sel.id;
    }
    if (key === 'identity') return identityType(sel.type);
    if (key === 'profile') return '';
    if (item && item.sub) return item.sub;
    if (key === 'account') { var a = d.active_ad_account || {}; return (p === 'google' ? 'Customer ID ' : 'ID ') + String(sel.id).replace(/^act_/, '') + (a.currency ? ' · ' + a.currency : ''); }
    return 'ID ' + sel.id;
  }
  function stepper(p, key) {
    var steps = STEPS[p];
    if (steps.length < 2) return '';
    var i = stepIndex(p, key);
    return '<div class="adp-step__n">Step ' + (i + 1) + ' of ' + steps.length + (steps[i].optional ? ' · optional' : '') + '</div>';
  }
  function stepIntro(p, key) {
    if (p === 'meta' && key === 'page') return 'The Facebook Page your ads run under: Pages owned by, or shared with, the Business that owns this ad account.';
    if (p === 'meta' && key === 'pixel') return 'Pixels (datasets) on the selected ad account, used to measure conversions. Optional: awareness and traffic ads run without one.';
    if (p === 'tiktok' && key === 'identity') return 'The TikTok identity your ads are published under. TikTok lists these per advertiser account.';
    if (p === 'snapchat' && key === 'profile') return 'Shown on your Snap Ads. Find it in Snap Business Manager → Public Profiles. Snapchat may reject ads without one.';
    if (p === 'google') return 'The Google Ads account CAMO reads and manages campaigns in.';
    return 'The ' + SHORT[p] + ' ad account CAMO reads and manages campaigns in.';
  }
  function listHtml(p, key) {
    var st = S[p], L = st.lists[key] || { items: [], loading: true };
    var sel = selection(p, key);
    var html = '';
    if (L.error) html += '<div class="adp-err" role="alert"><span>' + esc(L.error) + '</span><button type="button" class="adp-link" data-adp="retry" data-p="' + p + '" data-step="' + key + '">Try again</button></div>';
    if (L.note && !L.loading) html += '<p class="adp-info">' + esc(L.note) + '</p>';
    if (!L.items.length) {
      if (L.loading) return html + '<div class="adp-skel" aria-label="Loading"><i></i><i></i></div>';
      if (L.error) return html;
      return html + emptyHtml(p, key);
    }
    html += '<ul class="adp-list" role="list">' + L.items.map(function (it) {
      var active = sel && sel.id === it.id && !st.missing[key];
      var busy = st.busy === key + ':' + it.id;
      var btn = active ? '<span class="adp-badge">Active</span>'
        : it.disabled ? '<span class="adp-note" title="' + esc(it.disabled) + '">Not selectable</span>'
        : '<button type="button" class="adp-set" data-adp="choose" data-p="' + p + '" data-step="' + key + '" data-id="' + esc(it.id) + '"' + (st.busy ? ' disabled' : '') + '>' + (busy ? 'Saving…' : 'Set active') + '</button>';
      return '<li class="adp-row' + (active ? ' is-active' : '') + '"><div class="adp-row__t"><span class="adp-row__n">' + esc(it.name) + '</span><span class="adp-row__s">' + esc(it.disabled || it.sub || '') + '</span></div>' + btn + '</li>';
    }).join('') + '</ul>';
    if (L.loading) html += '<div class="adp-muted adp-small">Checking with ' + SHORT[p] + '…</div>';
    return html;
  }
  function emptyHtml(p, key) {
    if (key === 'account') {
      var create = p === 'tiktok' ? '<button type="button" class="adp-link" data-adp="create" data-p="tiktok">Create a TikTok ad account</button>'
        : p === 'pinterest' ? '<button type="button" class="adp-link" data-adp="create" data-p="pinterest">Create a Pinterest ad account</button>' : '';
      return '<div class="adp-empty">No ' + SHORT[p] + ' ad accounts are accessible with this login. Create one in ' + NAME[p] + ', or reconnect with a login that has access. ' + create + '</div>' + createForm(p);
    }
    if (key === 'page') { var L = S[p].lists.page || {}; return '<div class="adp-empty">' + (L.basis === 'business' ? 'No Facebook Page is owned by or shared with ' + esc((L.business && L.business.name) || 'the Business that owns this ad account') + '. Add a Page to that Business in Meta Business settings, then use Refresh.' : 'Your Meta login has no Facebook Page it can advertise for. Create a Page or ask its admin for access, then use Refresh.') + '</div>'; }
    if (key === 'pixel') return '<div class="adp-empty">Meta lists no Pixel on this ad account. You can create one in Advertising settings, or skip this step.</div>';
    if (key === 'identity') return '<div class="adp-empty">TikTok lists no identity on this advertiser account. Authorize a TikTok account in TikTok Business Center, then try again.</div>';
    return '';
  }
  // In-app account creation (the existing setup routes), opened on request.
  function createForm(p) {
    var st = S[p];
    if (!st.createOpen) return '';
    if (p === 'tiktok') return '<div class="adp-form"><input type="text" class="adp-input" id="conTiktokAcctName" placeholder="New ad account name"><button type="button" class="adp-set" id="conTiktokCreateBtn" onclick="_conCreateTikTokAdvertiser()">Create</button></div><div class="adp-small adp-muted" id="conTiktokCreateResult"></div>';
    if (p === 'pinterest') return '<div class="adp-form"><input type="text" class="adp-input" id="conPinterestAcctName" placeholder="New ad account name"><select class="adp-input" id="conPinterestAcctCountry"><option value="US">United States</option><option value="GB">United Kingdom</option><option value="CA">Canada</option><option value="AU">Australia</option><option value="DE">Germany</option><option value="FR">France</option></select><button type="button" class="adp-set" id="conPinterestCreateBtn" onclick="_conCreatePinterestAdAccount()">Create</button></div><div class="adp-small adp-muted" id="conPinterestCreateResult"></div>';
    return '';
  }
  function profileHtml(p) {
    var st = S[p], sel = selection(p, 'profile');
    var val = st.profileDraft != null ? st.profileDraft : (sel ? sel.id : '');
    return '<div class="adp-form"><label class="adp-sr" for="adpSnapProfile">Snapchat Public Profile ID</label><input type="text" class="adp-input" id="adpSnapProfile" spellcheck="false" autocomplete="off" placeholder="e.g. 1a2b3c4d-5e6f-…" value="' + esc(val) + '">' +
      '<button type="button" class="adp-set" data-adp="profile" data-p="' + p + '"' + (st.busy ? ' disabled' : '') + '>' + (st.busy === 'profile' ? 'Saving…' : (sel ? 'Update' : 'Save')) + '</button></div>' +
      (st.profileError ? '<div class="adp-err" role="alert"><span>' + esc(st.profileError) + '</span></div>' : '');
  }
  // ChatGPT Ads: paste the API key (made in Ads Manager → Settings → API
  // keys). The value is sent once and cleared; it is never shown again.
  var CGPT_KEYS_URL = 'https://ads.openai.com/settings';
  function keyFormHtml(p, mode) {
    var st = S[p];
    var intro = mode === 'reauth'
      ? (st.reauthReason || 'ChatGPT Ads no longer accepts the saved API key. Paste a new key for this ad account.')
      : mode === 'add' ? 'Paste the API key of another ChatGPT Ads ad account. Each key belongs to one ad account.'
      : 'ChatGPT Ads connects with your own API key instead of a sign-in. Each key belongs to one ad account.';
    var how = mode === 'new' ? '<ol class="adp-steps-how">' +
      '<li>No ChatGPT Ads account yet? <a href="https://ads.openai.com/" target="_blank" rel="noopener noreferrer">Create one at ads.openai.com</a> and add a payment method.</li>' +
      '<li>In Ads Manager, open <a href="' + CGPT_KEYS_URL + '" target="_blank" rel="noopener noreferrer">Settings → API keys</a> and create a key.</li>' +
      '<li>Copy the key and paste it below.</li></ol>' : '';
    return '<p class="adp-text' + (mode === 'reauth' ? ' adp-text--warn' : '') + '">' + esc(intro) + '</p>' + how +
      '<div class="adp-form adp-form--key"><label class="adp-sr" for="adpCgptKey">ChatGPT Ads API key</label>' +
      '<input type="password" class="adp-input" id="adpCgptKey" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="Paste your API key"' + (st.busy ? ' disabled' : '') + '>' +
      '<button type="button" class="adp-set" data-adp="cgpt-key" data-p="' + p + '"' + (st.busy ? ' disabled' : '') + '>' + (st.busy === 'key' ? 'Checking…' : 'Connect') + '</button></div>' +
      (st.keyError ? '<div class="adp-err" role="alert"><span>' + esc(st.keyError) + '</span></div>' : '') +
      '<p class="adp-small adp-muted">CAMO checks the key with ChatGPT Ads, keeps it on CAMO’s server only and never shows it again. <a href="' + CGPT_KEYS_URL + '" target="_blank" rel="noopener noreferrer">Open Ads Manager → API keys</a></p>';
  }
  function saveKey(p) {
    var st = S[p];
    var input = document.getElementById('adpCgptKey');
    if (!input || st.busy) return;
    var key = input.value.trim();
    if (!key) { st.keyError = 'Paste your ChatGPT Ads API key first.'; render(p); return; }
    input.value = '';
    st.busy = 'key'; st.keyError = null; render(p);
    api('/api/chatgpt/connect', { method: 'POST', body: JSON.stringify({ apiKey: key }) }).then(function (r) {
      key = null;
      st.busy = null;
      if (!r.ok) { st.keyError = (r.data && r.data.error) || 'CAMO couldn’t check this key. Try again.'; render(p); return; }
      st.keyError = null; st.addingKey = false; st.reauthReason = null;
      invalidate(p);
      toastMsg('ChatGPT Ads connected: ' + ((r.data.account && r.data.account.name) || 'ad account'), 'ok');
      if (window.orvWorkspace && window.orvWorkspace._clearApiCache) { try { window.orvWorkspace._clearApiCache(); } catch (_) {} }
      fetchStatus(p, { quiet: true });
      try { document.dispatchEvent(new CustomEvent('adp:connected', { detail: { platform: p } })); } catch (_) {}
    }).catch(function () { key = null; st.busy = null; st.keyError = 'Network error. Nothing was saved. Try again.'; render(p); });
  }

  function bodyHtml(p) {
    var st = S[p];
    if (p === 'chatgpt' && (st.phase === 'off' || st.phase === 'reauth' || (st.phase === 'on' && st.addingKey))) {
      return keyFormHtml(p, st.phase === 'reauth' ? 'reauth' : st.phase === 'on' ? 'add' : 'new') + (st.phase === 'on' ? '<button type="button" class="adp-link" data-adp="cgpt-cancel" data-p="' + p + '">Cancel</button>' : '');
    }
    if (st.phase === 'loading') return '<div class="adp-skel" aria-label="Loading"><i></i><i></i><i></i></div>';
    if (st.phase === 'unavailable') return p === 'google'
      ? '<p class="adp-text">Connecting Google Ads will be available soon. Google is reviewing CAMO’s access first. You can already use the other platforms.</p>'
      : '<p class="adp-text">Snapchat Ads isn’t set up on CAMO’s server yet.</p>';
    if (st.phase === 'unknown') return '<div class="adp-err" role="alert"><span>' + esc(st.statusError || 'Couldn’t check this connection.') + '</span><button type="button" class="adp-link" data-adp="status" data-p="' + p + '">Try again</button></div>';
    if (st.phase === 'off') return '<p class="adp-text">Connect ' + esc(NAME[p]) + ', then choose what CAMO works with:</p><ol class="adp-outline">' + STEPS[p].map(function (s) { return '<li><span>' + esc(s.label) + '</span>' + (s.optional ? '<em>optional</em>' : '') + '</li>'; }).join('') + '</ol>';
    if (st.phase === 'reauth') {
      var sums = STEPS[p].filter(function (s) { return selection(p, s.key); }).map(function (s) { return summaryRow(p, s.key, { readonly: true }); }).join('');
      return '<p class="adp-text adp-text--warn">' + esc(st.reauthReason || ('Your ' + SHORT[p] + ' login expired or its access was removed. Reconnect to keep using it.')) + ' Your saved choices stay.</p>' + (sums ? '<div class="adp-sums is-muted">' + sums + '</div>' : '');
    }
    // connected
    var cur = currentStep(p);
    var html = '';
    var sums2 = STEPS[p].filter(function (s) { return s.key !== cur && (cur == null || stepIndex(p, s.key) < stepIndex(p, cur) || selection(p, s.key)); }).map(function (s) { return summaryRow(p, s.key); }).join('');
    if (sums2) html += '<div class="adp-sums">' + sums2 + '</div>';
    if (cur) {
      var def = stepDef(p, cur);
      html += '<div class="adp-step" aria-live="polite">' + stepper(p, cur) +
        '<div class="adp-step__h"><span class="adp-step__t">Choose your ' + esc(def.noun || def.label.toLowerCase()) + '</span>' +
        (st.editing ? '<button type="button" class="adp-link" data-adp="cancel" data-p="' + p + '">Cancel</button>' : '') +
        (def.optional && !st.editing ? '<button type="button" class="adp-link" data-adp="skip" data-p="' + p + '" data-step="' + cur + '">Skip</button>' : '') +
        '</div>' + (st.missing[cur] && selection(p, cur) ? '<p class="adp-text adp-text--warn adp-small" role="status">Your saved ' + esc(def.noun || def.label.toLowerCase()) + ' “' + esc(selection(p, cur).name) + '” is no longer accessible with this login. Choose another one.</p>' : '') +
        '<p class="adp-step__i">' + esc(stepIntro(p, cur)) + '</p>' +
        (cur === 'profile' ? profileHtml(p) : listHtml(p, cur)) + '</div>';
    } else if (isReady(p)) {
      html += '<div class="adp-ready">Ready to advertise</div>';
    }
    return html;
  }
  function footHtml(p) {
    var st = S[p];
    var cap = CAP[p];
    if (p === 'chatgpt') {
      if (st.phase === 'off' || st.phase === 'loading') return '';
      if (st.phase === 'unknown') return '<button type="button" class="adp-btn" data-adp="status" data-p="' + p + '">Try again</button>';
      return (st.phase === 'on' && !st.addingKey ? '<button type="button" class="adp-btn" data-adp="cgpt-add" data-p="' + p + '">Add another ad account</button>' : '') +
        '<button type="button" class="adp-btn adp-btn--quiet" id="conBtn' + cap + 'Disc" onclick="conDisconnect(\'' + p + '\')">' + esc(tr('conDisconnectBtn', 'Disconnect')) + '</button>';
    }
    if (st.phase === 'off' || st.phase === 'unknown') return '<button type="button" class="adp-btn adp-btn--primary" id="conBtn' + cap + '" onclick="conConnect(\'' + p + '\')">' + esc(tr('conConnect' + cap + 'Btn', 'Connect ' + NAME[p] + ' →')) + '</button>';
    if (st.phase === 'unavailable') return '<button type="button" class="adp-btn" disabled>Coming soon</button>';
    if (st.phase === 'loading') return '';
    var re = st.phase === 'reauth'
      ? '<button type="button" class="adp-btn adp-btn--primary" id="conBtn' + cap + '" onclick="conConnect(\'' + p + '\')">Reconnect ' + esc(NAME[p]) + '</button>'
      : '<button type="button" class="adp-btn" data-adp="refresh" data-p="' + p + '" title="Read your accounts again from ' + SHORT[p] + '">Refresh</button>';
    return re + '<button type="button" class="adp-btn adp-btn--quiet" id="conBtn' + cap + 'Disc" onclick="conDisconnect(\'' + p + '\')">' + esc(tr('conDisconnectBtn', 'Disconnect')) + '</button>';
  }
  function render(p, keepFocus) {
    var card = document.getElementById('conCard' + CAP[p]);
    if (!card) return;
    var st = S[p];
    var focusId = keepFocus && document.activeElement && document.activeElement.id;
    card.className = 'adp-card adp-card--' + p + ' is-' + st.phase + (st.phase === 'on' && isReady(p) ? ' is-ready' : '');
    card.setAttribute('data-platform', p);
    card.innerHTML =
      '<div class="adp-card__head">' +
        '<span class="adp-card__logo" aria-hidden="true">' + LOGO[p] + '</span>' +
        '<div class="adp-card__title"><h2 class="adp-card__name">' + esc(NAME[p]) + '</h2><span class="adp-card__sub">' + esc(headSub(p)) + '</span></div>' +
        pill(p) +
        '<button type="button" class="adp-card__open" onclick="_orvPlatOpen(\'' + p + '\')" aria-label="Open ' + esc(NAME[p]) + ' in a new tab" title="Open ' + esc(NAME[p]) + '"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="12" height="12" aria-hidden="true"><path d="M6 3h7v7M13 3 4 12"/></svg></button>' +
      '</div>' +
      '<div class="adp-card__body">' + bodyHtml(p) + '</div>' +
      '<div class="adp-card__foot">' + footHtml(p) + '</div>';
    if (focusId) { var f = document.getElementById(focusId); if (f) f.focus(); }
  }

  // ── events (one delegated listener; ids come from data attributes) ──
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-adp]');
    if (!b || !b.closest('.adp-card')) return;
    var p = b.getAttribute('data-p'), act = b.getAttribute('data-adp'), step = b.getAttribute('data-step');
    if (!S[p]) return;
    var st = S[p];
    if (act === 'choose') choose(p, step, b.getAttribute('data-id'));
    else if (act === 'edit') {
      st.editing = step; render(p);
      if (step !== 'profile' && LIST_EP[step] && LIST_EP[step][p] && !(st.lists[step] && (st.lists[step].live || st.lists[step].loading))) loadList(p, step);
    }
    else if (act === 'cancel') { st.editing = null; st.profileError = null; st.profileDraft = null; render(p); }
    else if (act === 'skip') { setSkipped(p, step, true); st.editing = null; render(p); }
    else if (act === 'retry') loadList(p, step);
    else if (act === 'status') fetchStatus(p);
    else if (act === 'profile') saveProfile(p);
    else if (act === 'cgpt-key') saveKey(p);
    else if (act === 'cgpt-add') { st.addingKey = true; st.keyError = null; render(p); var ki = document.getElementById('adpCgptKey'); if (ki) ki.focus(); }
    else if (act === 'cgpt-cancel') { st.addingKey = false; st.keyError = null; render(p); }
    else if (act === 'create') { st.createOpen = !st.createOpen; render(p); }
    else if (act === 'refresh') { st.liveLoaded = {}; st.missing = {}; fetchStatus(p, { quiet: true }); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target && e.target.id === 'adpSnapProfile') { e.preventDefault(); saveProfile('snapchat'); }
    if (e.key === 'Enter' && e.target && e.target.id === 'adpCgptKey') { e.preventDefault(); saveKey('chatgpt'); }
  });
  // Open a step's list as soon as it becomes the current step.
  function ensureStepList(p) {
    var cur = currentStep(p), st = S[p];
    if (!cur || cur === 'profile' || st.phase !== 'on') return;
    var L = st.lists[cur];
    if (cur === 'account') return; // loaded by revalidate()
    if (!L || (!L.live && !L.loading && !L.error)) { st.liveLoaded[cur] = true; loadList(p, cur); }
  }
  var _render = render;
  render = function (p, keepFocus) { _render(p, keepFocus); paintTile(p); if (S[p].phase === 'on') setTimeout(function () { ensureStepList(p); }, 0); };

  // ── Overview + detail (2026-12) ──
  // The page shows five equal, neutral tiles (logo in the platform's own
  // colours, status, the ad account in use). A tile opens that platform's
  // detail: the step card above (ad account / Page / Pixel / identity —
  // unchanged) and, from js/workspaces-ui.js, its logins and ad accounts with
  // their workspace, default, link / unlink and connect another login.
  // #bizPanelConnections[data-adp-view] = 'grid' | '<platform>' (css/ad-platforms.css).
  var V = { open: null };
  function panelEl() { return document.getElementById('bizPanelConnections'); }
  function ensureShell() {
    var panel = panelEl(); if (!panel) return null;
    var grid = document.getElementById('adpGrid');
    if (!grid) {
      grid = document.createElement('div');
      grid.id = 'adpGrid'; grid.className = 'adp-grid'; grid.setAttribute('role', 'list'); grid.setAttribute('aria-label', 'Ad platforms');
      grid.innerHTML = ORDER.map(function (p) { return '<div role="listitem" class="adp-grid__i"><button type="button" class="adp-tile adp-tile--' + p + '" data-adp-open="' + p + '" aria-label="' + esc(NAME[p]) + '"></button></div>'; }).join('');
      var crumb = document.createElement('div');
      crumb.className = 'adp-crumb'; crumb.id = 'adpCrumb';
      crumb.innerHTML = '<button type="button" class="adp-crumb__back" data-adp-back><span aria-hidden="true">←</span> Ad Platforms</button><span class="adp-crumb__sep" aria-hidden="true">/</span><span class="adp-crumb__here" id="adpCrumbHere"></span>';
      var wrap = panel.querySelector('.con-wrap');
      panel.insertBefore(grid, wrap || null);
      panel.insertBefore(crumb, wrap || null);
      panel.addEventListener('click', function (e) {
        var o = e.target.closest('[data-adp-open]'); if (o) { openDetail(o.getAttribute('data-adp-open')); return; }
        if (e.target.closest('[data-adp-back]')) showGrid(true);
      });
      if (!panel.hasAttribute('data-adp-view')) panel.setAttribute('data-adp-view', 'grid');
    }
    return grid;
  }
  function tileLine(p) {
    var st = S[p];
    if (st.phase === 'loading') return 'Checking…';
    if (st.phase === 'off') return 'Not connected';
    if (st.phase === 'unknown') return 'Status unavailable — open to retry';
    if (st.phase === 'unavailable') return 'Not available yet';
    var acc = selection(p, 'account');
    if (st.phase === 'reauth') return 'Reconnect to keep managing campaigns';
    if (!acc) return 'Choose the ad account to use';
    return acc.name + (isReady(p) ? '' : ' · setup needed');
  }
  function paintTile(p) {
    if (!ensureShell()) return;
    var b = document.querySelector('#adpGrid [data-adp-open="' + p + '"]'); if (!b) return;
    var st = S[p];
    var extra = typeof window._camoAccSummary === 'function' ? window._camoAccSummary(p) : '';
    var map = { loading: ['is-loading', 'Checking…'], off: ['is-off', 'Not connected'], on: isReady(p) ? ['is-on', 'Connected'] : ['is-setup', 'Setup needed'], reauth: ['is-warn', 'Reconnect required'], unknown: ['is-off', 'Status unavailable'], unavailable: ['is-off', 'Not available yet'] };
    var m = map[st.phase] || map.loading;
    var acc = (st.phase === 'on' || st.phase === 'reauth') && selection(p, 'account');
    b.className = 'adp-tile adp-tile--' + p + ' is-' + st.phase;
    b.setAttribute('aria-label', NAME[p] + ': ' + m[1] + '. ' + tileLine(p) + (extra ? '. ' + extra : '') + '. Open');
    b.innerHTML =
      '<span class="adp-tile__top"><span class="adp-tile__logo adp-tile__logo--' + p + '" aria-hidden="true">' + LOGO[p] + '</span>' +
      '<span class="adp-pill ' + m[0] + '"><span class="adp-pill__dot" aria-hidden="true"></span>' + esc(m[1]) + '</span></span>' +
      '<span class="adp-tile__name">' + esc(NAME[p]) + '</span>' +
      '<span class="adp-tile__k">' + (acc ? 'Ad account in use' : '&nbsp;') + '</span>' +
      '<span class="adp-tile__v">' + esc(tileLine(p)) + '</span>' +
      '<span class="adp-tile__x">' + esc(extra || '') + '</span>' +
      '<span class="adp-tile__go">' + (st.phase === 'off' ? 'Connect' : st.phase === 'unavailable' ? 'Details' : 'Manage') + ' <span aria-hidden="true">→</span></span>';
  }
  function paintGrid() { ORDER.forEach(paintTile); }
  function setView(p) {
    var panel = panelEl(); if (!panel) return;
    ensureShell();
    V.open = p || null;
    panel.setAttribute('data-adp-view', p || 'grid');
    var here = document.getElementById('adpCrumbHere'); if (here) here.textContent = p ? NAME[p] : '';
    try { document.dispatchEvent(new CustomEvent('adp:view', { detail: { platform: V.open } })); } catch (_) {}
  }
  function openDetail(p) {
    if (!S[p]) return;
    setView(p);
    S[p].editing = null;
    render(p);
    // Fetch only what isn't known yet: a refetch here would replace a live
    // list (or its error, e.g. a rate limit) with the stored one.
    if (S[p].phase !== 'loading' && !S[p].d) fetchStatus(p, { quiet: false });
    var c = document.getElementById('adpCrumb'); if (c && c.scrollIntoView) try { c.scrollIntoView({ block: 'nearest' }); } catch (_) {}
    var back = document.querySelector('#adpCrumb [data-adp-back]'); if (back) try { back.focus({ preventScroll: true }); } catch (_) {}
  }
  function showGrid(focusTile) {
    var was = V.open;
    setView(null);
    paintGrid();
    if (focusTile && was) { var t = document.querySelector('#adpGrid [data-adp-open="' + was + '"]'); if (t) t.focus(); }
  }
  window.orvAdpOpen = openDetail;
  window.orvAdpCanConnect = function (p) { var d = S[p] && S[p].d; return !(d && d.connect_available === false); };
  window.orvAdpGrid = function () { showGrid(false); };
  window.orvAdpView = function () { return V.open; };
  window._adpPaintGrid = paintGrid;

  // ── public API (names other code already calls) ──
  window._conFetchStatus = function (p) { if (S[p]) return fetchStatus(p, { quiet: !!S[p].d }); };
  window._conApplyCard = function (p, connected) {
    if (!S[p]) return;
    if (!connected) { S[p] = blank(); S[p].phase = 'off'; publish(p); render(p); }
    else fetchStatus(p, { quiet: true });
  };
  // Legacy entry point (Settings): only the account id is sent; the server
  // takes names from its own record.
  window.conSetActive = function (p, accountId) {
    if (!S[p]) return;
    var id = p === 'google' ? String(accountId).replace(/-/g, '') : String(accountId);
    var L = S[p].lists.account;
    if (!L || !L.items.some(function (x) { return x.id === id; })) {
      S[p].lists.account = { items: (L && L.items || []).concat([{ id: id, name: id }]), loading: false };
    }
    return choose(p, 'account', id);
  };
  window.conSetActivePage = function (pageId) { return choose('meta', 'page', String(pageId)); };
  window.conSaveSnapProfile = function () { saveProfile('snapchat'); };
  // "Connect" / "Connect another login" for ChatGPT Ads: open its card on the key form.
  window.orvAdpChatgptKey = function () {
    var st = S.chatgpt; if (!st) return;
    if (st.phase === 'on') st.addingKey = true;
    openDetail('chatgpt');
    setTimeout(function () { var ki = document.getElementById('adpCgptKey'); if (ki) try { ki.focus(); } catch (_) {} }, 0);
  };
  window._conMarkUnknown = function (p) { if (S[p]) { S[p].phase = 'unknown'; publish(p); render(p); } };

  window.initIntegrations = function () {
    var oar = window._pendingOAuthResult;
    if (oar) {
      window._pendingOAuthResult = null;
      var errMap = {
        access_denied: 'You cancelled the permission screen. Nothing was connected.',
        token_exchange: 'The platform didn’t complete the sign-in. Try again.',
        invalid_state: 'The sign-in took too long or was opened twice. Try again.',
        db: 'Connected, but CAMO couldn’t save it. Try again.',
        network: 'Couldn’t reach the platform. Try again.',
        not_configured: 'This platform isn’t set up on CAMO’s server yet.',
        missing_token: 'Your CAMO session wasn’t found. Sign in and try again.',
        invalid_token: 'Your CAMO session has ended. Sign in and try again.',
        auth_error: 'Your CAMO session couldn’t be checked. Try again.',
        missing_params: 'The platform returned without an answer. Try again.'
      };
      setTimeout(function () {
        var nm = NAME[oar.provider] || 'Account';
        if (oar.connected) toastMsg(nm + ' ' + tr('toastConnectedSuffix', 'connected!'));
        else if (oar.error) {
          var why = (oar.reason && typeof window._oauthReturnMessage === 'function') ? nm + ' ' + window._oauthReturnMessage(oar) : null;
          toastMsg(why || (nm + ': ' + (errMap[oar.error] || tr('toastConnectionFailedShort', 'connection failed.'))), 'err');
        }
      }, 200);
    }
    // A new visit starts on the overview; back from a platform's sign-in it
    // opens that platform (to choose the ad account right away).
    if (oar && oar.provider && S[oar.provider]) setView(oar.provider); else setView(null);
    ORDER.forEach(function (p) {
      var st = S[p];
      // A new visit re-checks the saved choices against the live lists.
      st.liveLoaded = {}; st.editing = null; st.createOpen = false;
      if (!st.d) render(p); else paintTile(p);
      fetchStatus(p, { quiet: !!st.d });
    });
  };

  // Test hook (read-only view of what is drawn from).
  window._adpState = function (p) { var st = S[p]; return st ? { phase: st.phase, step: currentStep(p), ready: isReady(p), missing: Object.assign({}, st.missing) } : null; };
})();
