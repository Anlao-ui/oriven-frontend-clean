/* ════════════════════════════════════════════════════════════════
   Workspaces (2026-12): the user's own business + client workspaces.

   Security lives on the server: every request carries X-Workspace-Id
   (js/supabase.js adds it to apiFetch and to raw fetch() calls to the API)
   and the server checks membership and scopes every query. This file only
   remembers which workspace is open and keeps the browser's own copies
   apart:

   • Selection  localStorage "camo_ws_sel_v1" = { u: user id, id: workspace
                id } — only for a CLIENT workspace; no selection = the
                user's own business (the server's default). A selection that
                belongs to another signed-in user is ignored and removed.
   • Storage    while a client workspace is open, CAMO's own localStorage /
                sessionStorage keys (oriven*, orv*, _orv*, camo*) are read and
                written as "ws:<id>:<key>", so drafts, cached briefs, assistant
                history, … of one client never show in another. Account-level
                keys (sign-in, consent, plan/checkout, language, currency) stay
                shared. The own business keeps the original keys, so nothing
                an existing user had is lost.
   • Switching  saves the selection and reloads the app: no in-memory state
                of the previous workspace survives.
   • Refused    a 403 WORKSPACE_FORBIDDEN (removed from the workspace,
                archived) → back to the own business, with a message.

   Must load BEFORE js/supabase.js and every script that uses storage.
   Public: window.camoWorkspaces (id, current, list, load, switchTo, create,
   onChange, label, isClient, header).
   ════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.camoWorkspaces) return;

  var SEL_KEY = 'camo_ws_sel_v1';
  var NOTICE_KEY = 'camo_ws_notice_v1';
  // An invitation link (/app?invite=<token>) is remembered until it is
  // handled: sign-in, sign-up and email verification can happen in between
  // (and in another tab), and sign-in rewrites the address to /app.
  var INVITE_KEY = 'camo_ws_invite';
  // Account-level keys: the same in every workspace.
  var SHARED = /^(sb-|camo_ws_|orv_consent|orv_display_currency|orv_fx_rates|orv_first_touch|orv_tag_debug|orv_ai_tucked|orv_flex_prompt_|oriven_settings|oriven_tz_sent|oriven_checkout_plan|oriven_selected_plan|oriven_post_payment|oriven_plans_offered|oriven_needs_onboarding|oriven_free_campaign_used|oriven_fcused|session_id)/;
  // CAMO's own keys (third-party SDK keys are left alone).
  var OWN = /^(oriven|orv|_orv|camo|_prf)/i;
  var ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

  (function captureInvite() {
    try {
      var q = new URLSearchParams(location.search), t = q.get('invite');
      if (!t) return;
      if (/^[A-Za-z0-9_-]{20,128}$/.test(t)) localStorage.setItem(INVITE_KEY, JSON.stringify({ t: t, at: Date.now() }));
      q.delete('invite');
      var rest = q.toString();
      history.replaceState(history.state, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
    } catch (_) {}
  })();

  var P = Storage.prototype;
  var nGet = P.getItem, nSet = P.setItem, nRemove = P.removeItem;

  function sessionUid() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && /^sb-.*-auth-token$/.test(k)) {
          var v = JSON.parse(nGet.call(localStorage, k) || 'null');
          var u = v && (v.user || (v.currentSession && v.currentSession.user));
          if (u && u.id) return String(u.id);
        }
      }
    } catch (_) {}
    return null;
  }
  function readSel() { try { return JSON.parse(nGet.call(localStorage, SEL_KEY) || 'null'); } catch (_) { return null; } }
  function writeSel(v) { try { if (v) nSet.call(localStorage, SEL_KEY, JSON.stringify(v)); else nRemove.call(localStorage, SEL_KEY); } catch (_) {} }

  // The workspace this page works in (null = own business).
  var wsId = null;
  (function boot() {
    var sel = readSel();
    if (!sel || !sel.id || !ID_RE.test(String(sel.id))) { if (sel) writeSel(null); return; }
    var uid = sessionUid();
    if (!uid || sel.u !== uid) { writeSel(null); return; } // another account (or signed out)
    wsId = String(sel.id);
  })();

  // ── storage namespacing ──
  function mapKey(store, k) {
    if (!wsId || (store !== window.localStorage && store !== window.sessionStorage)) return k;
    k = String(k);
    if (SHARED.test(k) || !OWN.test(k)) return k;
    return 'ws:' + wsId + ':' + k;
  }
  try {
    P.getItem = function (k) { return nGet.call(this, mapKey(this, k)); };
    P.setItem = function (k, v) { return nSet.call(this, mapKey(this, k), v); };
    P.removeItem = function (k) { return nRemove.call(this, mapKey(this, k)); };
  } catch (_) { /* storage unavailable: nothing to separate */ }

  // ── state ──
  var W = {
    current: null,   // { id, name, kind, role, isDefault }
    list: [],
    loaded: false,
    _subs: []
  };
  W.id = function () { return wsId; };
  W.isClient = function () { return !!wsId; };
  W.header = function () { return wsId ? { 'X-Workspace-Id': wsId } : {}; };
  W.onChange = function (fn) { if (typeof fn === 'function') { W._subs.push(fn); if (W.loaded) try { fn(W); } catch (_) {} } };
  function emit() { W._subs.forEach(function (fn) { try { fn(W); } catch (e) { console.warn('[workspaces] listener:', e && e.message); } }); try { document.dispatchEvent(new CustomEvent('camo:workspace', { detail: { id: wsId, current: W.current } })); } catch (_) {} }
  W.label = function () { return W.current ? W.current.name : ''; };
  W.canEdit = function () { return !W.current || W.current.role !== 'viewer'; };

  function api(path, opts) { return typeof window.apiFetch === 'function' ? window.apiFetch(path, opts) : Promise.reject(new Error('apiFetch missing')); }

  // Back to the own business (selection removed) with an optional message
  // shown after the reload.
  function leave(message) {
    writeSel(null);
    try { if (message) nSet.call(sessionStorage, NOTICE_KEY, message); } catch (_) {}
    window.location.reload();
  }
  W.forbidden = function (msg) {
    if (!wsId || W._leaving) return;
    W._leaving = true;
    leave(msg || 'You no longer have access to that workspace. You’re back in your own business.');
  };

  W.load = function () {
    if (W._loading) return W._loading;
    W._loading = api('/api/workspaces').then(function (r) {
      W._loading = null;
      if (!r.ok || !r.data || !Array.isArray(r.data.workspaces)) return W;
      W.list = r.data.workspaces;
      var cur = null;
      W.list.forEach(function (w) { if (wsId ? w.id === wsId : w.isDefault) cur = w; });
      if (wsId && !cur) { W.forbidden(); return W; }
      W.current = cur || W.list.filter(function (w) { return w.isDefault; })[0] || null;
      W.loaded = true;
      document.documentElement.setAttribute('data-camo-ws', wsId ? 'client' : 'own');
      emit();
      return W;
    }, function () { W._loading = null; return W; });
    return W._loading;
  };

  W.switchTo = function (id) {
    var target = W.list.filter(function (w) { return w.id === id; })[0];
    if (!target) return;
    if ((target.isDefault && !wsId) || target.id === wsId) return;
    var uid = sessionUid() || (window._currentUser && window._currentUser.id);
    writeSel(target.isDefault ? null : { u: uid, id: target.id });
    try { nSet.call(sessionStorage, NOTICE_KEY, 'Switched to ' + target.name + '.'); } catch (_) {}
    window.location.reload();
  };

  W.create = function (name, kind) {
    return api('/api/workspaces', { method: 'POST', body: JSON.stringify({ name: name, kind: kind || 'client' }) }).then(function (r) {
      if (r.ok && r.data && r.data.workspace) { W.list.push(Object.assign({ role: 'owner', isDefault: false }, r.data.workspace)); emit(); }
      return r;
    });
  };
  // The new name comes back from the server (cleaned there) and replaces the
  // old one everywhere the app shows it (sidebar, Workspace page, pickers).
  W.rename = function (id, name) { return api('/api/workspaces/' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify({ name: name }) }).then(function (r) { if (r.ok) { var nm = (r.data && r.data.workspace && r.data.workspace.name) || name; W.list.forEach(function (w) { if (w.id === id) w.name = nm; }); if (W.current && W.current.id === id) W.current.name = nm; emit(); } return r; }); };
  W.refresh = function () { W._loading = null; return W.load(); };
  // A remembered invitation (see captureInvite above); expires locally after 14 days.
  W.pendingInvite = function () {
    try { var v = JSON.parse(nGet.call(localStorage, INVITE_KEY) || 'null'); if (v && v.t && Date.now() - (v.at || 0) < 14 * 864e5) return v.t; if (v) nRemove.call(localStorage, INVITE_KEY); } catch (_) {}
    return null;
  };
  W.clearInvite = function () { try { nRemove.call(localStorage, INVITE_KEY); } catch (_) {} };
  // Switch to a workspace the list doesn't have yet (just joined).
  W.switchToId = function (id, name) {
    if (!ID_RE.test(String(id || ''))) return;
    var uid = sessionUid() || (window._currentUser && window._currentUser.id);
    writeSel({ u: uid, id: String(id) });
    try { nSet.call(sessionStorage, NOTICE_KEY, name ? 'Welcome to ' + name + '.' : 'Switched workspace.'); } catch (_) {}
    window.location.reload();
  };
  // Team member without a plan of their own (server: access.via 'team',
  // access.teams = workspaces whose owner pays): work in one of those. true
  // when switching (the page reloads); false when already in one.
  W.teamOnly = false;
  W.ensureTeam = function (access) {
    var teams = (access && access.teams) || [];
    if (!teams.length) return false;
    W.teamOnly = true;
    if (wsId && teams.some(function (t) { return t.id === wsId; })) return false;
    var pick = teams[0];
    var uid = sessionUid() || (window._currentUser && window._currentUser.id);
    if (!uid) return false;
    // Never loop: one attempt per 15 s, also across the reload.
    try { var last = +(nGet.call(sessionStorage, 'camo_ws_team_try') || 0); if (Date.now() - last < 15000) return false; nSet.call(sessionStorage, 'camo_ws_team_try', String(Date.now())); } catch (_) { return false; }
    writeSel({ u: uid, id: String(pick.id) });
    try { nSet.call(sessionStorage, NOTICE_KEY, 'You’re working in ' + pick.name + '.'); } catch (_) {}
    window.location.reload();
    return true;
  };
  W.archive = function (id) {
    return api('/api/workspaces/' + encodeURIComponent(id), { method: 'DELETE' }).then(function (r) {
      if (r.ok) { W.list = W.list.filter(function (w) { return w.id !== id; }); if (id === wsId) leave('The workspace was archived. You’re back in your own business.'); else emit(); }
      return r;
    });
  };

  // A message left by the previous page (switch / refused).
  W.takeNotice = function () {
    try { var m = nGet.call(sessionStorage, NOTICE_KEY); if (m) nRemove.call(sessionStorage, NOTICE_KEY); return m; } catch (_) { return null; }
  };

  window.camoWorkspaces = W;
})();
