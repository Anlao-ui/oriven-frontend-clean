/* ════════════════════════════════════════════════════════════════
   Workspaces UI (2026-12) — css/workspaces.css (cws-*, cwp-*).

   1. Workspace page   sidebar → Workspace (#page-workspace, /app?view=workspace):
                       • Workspaces  every workspace you belong to: name, own
                                     business, your role, people, which one
                                     you're in; switch, rename, archive, new.
                       • Team        members (name, email, role, status) with
                                     a role menu, invitations (open / expired /
                                     accepted / revoked: resend, revoke) and
                                     an invite form (email + role). Real
                                     email when the server can send it;
                                     otherwise it says so and gives the link.
                       • Chat        a simple team chat per workspace.
   2. Ad Platforms     the open platform's logins and ad accounts (from GET
                       /api/accounts), shown under its card in the detail
                       view (js/adPlatforms.js): which workspace each account
                       is in, which login it comes from, the default, use /
                       remove / make default, connect another login,
                       disconnect a login.
   3. Publishing       POST /api/publish/<platform> gets the campaign's own ad
                       account; when the workspace has several and none was
                       chosen (409 ACCOUNT_REQUIRED) the user picks one, the
                       choice is saved on the campaign and the publish retried.
   4. Invitations      a link /app?invite=<token> (kept by js/workspaces.js
                       through sign-in / sign-up) → accept dialog once signed in.

   Every right is checked by the server; this file only mirrors it (buttons
   a role can't use are not shown, and a refusal from the server is shown
   as it comes).
   ════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var WS = window.camoWorkspaces;
  if (!WS || window._camoWsUi) return;
  window._camoWsUi = true;

  var LABEL = { google: 'Google Ads', meta: 'Meta Ads', tiktok: 'TikTok Ads', pinterest: 'Pinterest Ads', snapchat: 'Snapchat Ads' };
  var ROLE = { owner: 'Owner', editor: 'Editor', viewer: 'Viewer' };
  var ROLE_HINT = { owner: 'Everything, including the team', editor: 'Creates and changes things here', viewer: 'Can look and chat, not change' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toastMsg(m, kind) { if (typeof window.toast === 'function') window.toast(m, kind); }
  function api(path, opts) { return typeof window.apiFetch === 'function' ? window.apiFetch(path, opts).catch(function () { return { ok: false, status: 0, data: { error: 'Network error. Nothing was changed.' } }; }) : Promise.resolve({ ok: false, status: 0, data: {} }); }
  function errOf(r, fallback) { return (r && r.data && r.data.error) || fallback || 'Something went wrong. Nothing was changed.'; }
  function initials(name) { var p = String(name || '').split(/\s+/).map(function (w) { return w.replace(/[^\p{L}\p{N}]/gu, ''); }).filter(Boolean); return p.length ? (p[0][0] + (p[1] ? p[1][0] : '')).toUpperCase() : '?'; }
  function date(iso) { try { return iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : ''; } catch (_) { return ''; } }
  function time(iso) { try { var d = new Date(iso); var today = new Date().toDateString() === d.toDateString(); return today ? d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } }
  function confirmBox(msg) { return window.confirm(msg); }
  function wsById(id) { return (WS.list || []).filter(function (w) { return w.id === id; })[0] || null; }
  function canManage(w) { return !!(w && (w.canManage || w.isOwner || w.role === 'owner')); }

  // ══ 1. Workspace page ═════════════════════════════════════════════
  var PAGE = 'page-workspace';
  var P = { tab: 'workspaces', teamWs: null, members: null, seats: null, invites: null, invErr: null, memErr: null, teamLoading: false, renaming: null, creating: false, busy: false, lastLink: null, chat: null, chatErr: null, chatSending: false };

  function mountPage() {
    var pg = document.getElementById(PAGE);
    if (pg) return pg;
    var mc = document.querySelector('.mc'); if (!mc) return null;
    pg = document.createElement('div'); pg.className = 'page'; pg.id = PAGE;
    pg.innerHTML = '<div class="cwp" id="cwpRoot"></div>';
    mc.appendChild(pg);
    pg.addEventListener('click', onPageClick);
    pg.addEventListener('submit', onPageSubmit);
    pg.addEventListener('change', onPageChange);
    pg.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && P.renaming) { P.renaming = null; renderPage(); }
      var tab = e.target.closest && e.target.closest('[role="tab"]');
      if (tab && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        var tabs = Array.prototype.slice.call(pg.querySelectorAll('[role="tab"]'));
        var i = tabs.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : -1);
        var n = tabs[(i + tabs.length) % tabs.length]; if (n) { setTab(n.getAttribute('data-cwp-tab')); var f = pg.querySelector('[data-cwp-tab="' + P.tab + '"]'); if (f) f.focus(); }
      }
    });
    return pg;
  }
  function openPage(tab) {
    var pg = mountPage(); if (!pg) return;
    if (document.body.classList.contains('orv-ai-ws') && typeof window.orvCloseAi === 'function') window.orvCloseAi();
    if (typeof window._orvNav === 'function') window._orvNav('workspace', PAGE);
    document.querySelectorAll('.page').forEach(function (p) { if (p !== pg) p.classList.remove('active'); });
    pg.classList.add('active');
    var mc = document.querySelector('.mc'); if (mc) mc.scrollTop = 0;
    if (!P.teamWs || !wsById(P.teamWs)) P.teamWs = WS.current ? WS.current.id : null;
    setTab(tab || 'workspaces', true);
    if (!WS.loaded) WS.load().then(function () { if (!P.teamWs && WS.current) P.teamWs = WS.current.id; renderPage(); });
    else WS.refresh().then(renderPage);
    if (window.orvAppNavSync) window.orvAppNavSync();
  }
  function isOpen() { var pg = document.getElementById(PAGE); return !!(pg && pg.classList.contains('active')); }
  function setTab(tab, force) {
    if (['workspaces', 'team', 'chat'].indexOf(tab) < 0) tab = 'workspaces';
    var changed = tab !== P.tab;
    P.tab = tab;
    stopChat();
    if (tab === 'team' && (changed || force || !P.members)) loadTeam();
    if (tab === 'chat') { P.chat = null; loadChat(); }
    renderPage();
  }

  function loadTeam() {
    var id = P.teamWs; if (!id) return;
    P.teamLoading = true; P.memErr = null; P.invErr = null; renderPage();
    var w = wsById(id);
    Promise.all([
      api('/api/workspaces/' + encodeURIComponent(id) + '/members'),
      canManage(w) ? api('/api/workspaces/' + encodeURIComponent(id) + '/invitations') : Promise.resolve(null),
    ]).then(function (rs) {
      if (P.teamWs !== id) return;
      P.teamLoading = false;
      P.members = rs[0].ok ? (rs[0].data.members || []) : null;
      P.seats = rs[0].ok ? (rs[0].data.seats || null) : null;
      P.memErr = rs[0].ok ? null : errOf(rs[0], 'The team couldn’t be loaded. Try again.');
      if (rs[1]) { P.invites = rs[1].ok ? (rs[1].data.invitations || []) : null; P.invErr = rs[1].ok ? null : errOf(rs[1], 'Invitations couldn’t be loaded.'); }
      else { P.invites = null; P.invErr = null; }
      renderPage();
    });
  }

  // ── chat: the history comes from the server (GET …/messages, members only);
  // new messages arrive live through Supabase Realtime — a subscription to
  // INSERTs on workspace_messages of this workspace. Realtime applies the
  // table's row-level security to every subscriber, so only members of the
  // workspace receive anything. Writing goes through the server (role and
  // membership checked there). A dropped connection is said plainly and
  // retried with backoff; on reconnect the missed messages are fetched.
  var CH = { ch: null, ws: null, state: 'idle', retry: 0, timer: 0 };
  function sbClient() { var c = window.SB; return c && typeof c.channel === 'function' ? c : null; }
  function stopChat() {
    clearTimeout(CH.timer); CH.timer = 0;
    var old = CH.ch; CH.ch = null; CH.ws = null; CH.state = 'idle';
    if (old) { try { sbClient().removeChannel(old); } catch (_) {} }
  }
  function chatOpen(id) { return isOpen() && P.tab === 'chat' && P.teamWs === id; }
  function connectChat() {
    var id = P.teamWs, sb = sbClient();
    if (!id) return;
    if (CH.ch && CH.ws === id) return;
    stopChat();
    CH.ws = id;
    if (!sb) { CH.state = 'unavailable'; renderChatStatus(); return; }
    CH.state = CH.retry ? 'retrying' : 'connecting'; renderChatStatus();
    var ch = sb.channel('camo-ws-chat-' + id);
    CH.ch = ch;
    ch.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'workspace_messages', filter: 'workspace_id=eq.' + id }, function () {
      if (chatOpen(id)) loadChat(true); else if (!isOpen()) stopChat();
    }).subscribe(function (status) {
      if (CH.ch !== ch) return; // an old channel
      if (status === 'SUBSCRIBED') {
        var missed = CH.retry > 0 || CH.state === 'down';
        CH.state = 'live'; CH.retry = 0; renderChatStatus();
        if (missed) loadChat(true);
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        CH.state = 'down'; renderChatStatus(); retryChat(id);
      }
    });
  }
  function retryChat(id) {
    clearTimeout(CH.timer);
    var wait = Math.min(30000, 2000 * Math.pow(2, CH.retry));
    CH.retry++;
    CH.timer = setTimeout(function () {
      if (!chatOpen(id)) return;
      var old = CH.ch; CH.ch = null; CH.ws = null;
      if (old) { try { sbClient().removeChannel(old); } catch (_) {} }
      connectChat();
    }, wait);
  }
  function loadChat(quiet) {
    var id = P.teamWs; if (!id) return;
    var since = quiet && P.chat && P.chat.length ? P.chat[P.chat.length - 1].createdAt : null;
    if (!quiet) { P.chatErr = null; }
    api('/api/workspaces/' + encodeURIComponent(id) + '/messages' + (since ? '?after=' + encodeURIComponent(since) : '')).then(function (r) {
      if (P.teamWs !== id || P.tab !== 'chat') return;
      if (!r.ok) {
        if (quiet && P.chat) return; // the live state line already tells
        P.chatErr = r.status === 0 ? 'You seem to be offline. Messages load as soon as the connection is back.' : r.status === 503 ? 'Team chat isn’t available right now. Please try again in a moment.' : errOf(r, 'Messages couldn’t be loaded.');
        renderPage(); return;
      }
      P.chatErr = null;
      var got = (r.data && r.data.messages) || [];
      if (since) { var seen = {}; (P.chat || []).forEach(function (m) { seen[m.id] = 1; }); got = got.filter(function (m) { return !seen[m.id]; }); if (got.length) { P.chat = (P.chat || []).concat(got); renderChat(); } }
      else { P.chat = got; renderPage(); }
    });
    connectChat();
  }
  function chatStatusHtml() {
    var m = {
      connecting: ['is-wait', 'Connecting…'],
      retrying: ['is-wait', 'Reconnecting…'],
      live: ['is-live', 'Live'],
      down: ['is-down', 'Connection lost — reconnecting automatically. Messages you send are still delivered.'],
      unavailable: ['is-down', 'Live updates aren’t available here. Open the chat again to see new messages.'],
    }[CH.state];
    return m ? '<span class="cwp-live ' + m[0] + '"><span class="cwp-live__dot" aria-hidden="true"></span>' + esc(m[1]) + '</span>' : '';
  }
  function renderChatStatus() {
    var el = document.getElementById('cwpChatState'); if (el) el.innerHTML = chatStatusHtml();
  }
  function renderChat() {
    var list = document.getElementById('cwpChatList'); if (!list) return renderPage();
    list.innerHTML = chatItems();
    list.scrollTop = list.scrollHeight;
  }
  function chatItems() {
    if (!P.chat) return '<li class="cwp-empty" role="status">Loading messages…</li>';
    if (!P.chat.length) return '<li class="cwp-empty">No messages yet. Say hello to your team.</li>';
    return P.chat.map(function (m) {
      return '<li class="cwp-msg' + (m.mine ? ' is-mine' : '') + '"><div class="cwp-msg__h"><b>' + esc(m.mine ? 'You' : (m.author || 'Member')) + '</b><time datetime="' + esc(m.createdAt) + '">' + esc(time(m.createdAt)) + '</time></div><p>' + esc(m.body) + '</p></li>';
    }).join('');
  }

  function wsSelect(label) {
    var list = WS.list || [];
    if (list.length < 2) return '';
    return '<label class="cwp-wsel"><span>' + esc(label) + '</span><select class="cws-in cws-in--sm" data-cwp-wsel aria-label="' + esc(label) + '">' +
      list.map(function (w) { return '<option value="' + esc(w.id) + '"' + (w.id === P.teamWs ? ' selected' : '') + '>' + esc(w.name) + (w.ownBusiness || w.isDefault ? ' (own business)' : '') + '</option>'; }).join('') + '</select></label>';
  }

  function renderPage() {
    var root = document.getElementById('cwpRoot'); if (!root) return;
    var cur = WS.current || {};
    var head = '<header class="cwp-head"><div class="cwp-head__t"><span class="cwp-k">Workspace</span>' +
      '<h1>' + esc(cur.name || 'Workspace') + '</h1>' +
      '<p>' + esc(headLine(cur)) + '</p></div></header>';
    var tabs = [['workspaces', 'Workspaces'], ['team', 'Team'], ['chat', 'Chat']];
    var tabHtml = '<div class="cwp-tabs" role="tablist" aria-label="Workspace">' + tabs.map(function (t) {
      var on = P.tab === t[0];
      return '<button type="button" role="tab" id="cwpTab-' + t[0] + '" aria-controls="cwpPanel" aria-selected="' + on + '" tabindex="' + (on ? 0 : -1) + '" class="cwp-tab' + (on ? ' is-on' : '') + '" data-cwp-tab="' + t[0] + '">' + esc(t[1]) + '</button>';
    }).join('') + '</div>';
    var body = P.tab === 'team' ? teamHtml() : P.tab === 'chat' ? chatHtml() : workspacesHtml();
    root.innerHTML = head + tabHtml + '<section class="cwp-panel" id="cwpPanel" role="tabpanel" aria-labelledby="cwpTab-' + P.tab + '">' + body + '</section>';
    if (P.renaming) { var i = root.querySelector('[data-cwp-renameform] input'); if (i) { i.focus(); i.select(); } }
    var cl = document.getElementById('cwpChatList'); if (cl) cl.scrollTop = cl.scrollHeight;
  }

  // Who you are here and who pays — the one sentence under the title.
  function headLine(cur) {
    var mine = cur.isDefault || cur.isOwner;
    if (mine) return 'Your workspace. What you and your team do here uses the credits of your plan.';
    var role = cur.role === 'owner' ? 'an owner' : cur.role === 'editor' ? 'an editor' : cur.role === 'viewer' ? 'a viewer' : 'a member';
    var who = cur.ownerName || 'its owner';
    return 'You’re ' + role + ' in ' + (cur.ownerName ? who + '’s' : 'this') + ' workspace. ' + (cur.ownerName ? who + '’s' : 'The owner’s') + ' plan and credits pay for what you do here.';
  }
  function workspacesHtml() {
    var list = WS.list || [];
    var cur = WS.current || {};
    if (!WS.loaded && !list.length) return '<div class="cwp-card"><p class="cwp-empty">Loading workspaces…</p></div>';
    var rows = list.map(function (w) {
      var on = cur.id === w.id;
      var renaming = P.renaming === w.id;
      var name = renaming
        ? '<form class="cwp-inline" data-cwp-renameform="' + esc(w.id) + '"><input class="cws-in" name="n" maxlength="80" value="' + esc(w.name) + '" aria-label="New name for ' + esc(w.name) + '" required><button class="cws-btn cws-btn--pri" type="submit">Save</button><button class="cws-btn cws-btn--ghost" type="button" data-cwp-cancel>Cancel</button></form>'
        : '<b class="cwp-ws__n">' + esc(w.name) + '</b>';
      var mine = w.isDefault || w.isOwner;
      var needsPlan = WS.teamOnly && mine; // no plan of their own: their own workspaces wait for one
      var tags = (w.isDefault ? '<span class="cws-pill cws-pill--own">Own business</span>' : '') +
        (!mine ? '<span class="cwp-muted">' + esc(w.ownerName ? w.ownerName + '’s workspace' : 'Shared with you') + '</span>' : '') +
        (needsPlan ? '<span class="cws-pill cws-pill--off">Needs your own plan</span>' : '') +
        '<span class="cws-pill cws-pill--off">' + esc(w.isOwner ? 'Owner' : ROLE[w.role] || w.role) + '</span>' +
        '<span class="cwp-muted">' + (w.memberCount || 1) + ' ' + ((w.memberCount || 1) === 1 ? 'person' : 'people') + '</span>';
      var acts = renaming ? '' :
        (on ? '<span class="cws-pill cws-pill--acc">You’re here</span>' : needsPlan ? '<button type="button" class="cws-btn" data-cwp-plans>Choose a plan</button>' : '<button type="button" class="cws-btn" data-cwp-switch="' + esc(w.id) + '">Switch</button>') +
        '<button type="button" class="cws-btn cws-btn--ghost" data-cwp-team="' + esc(w.id) + '">Team</button>' +
        (canManage(w) ? '<button type="button" class="cws-btn cws-btn--ghost" data-cwp-rename="' + esc(w.id) + '">Rename</button>' : '') +
        (w.isOwner && !w.isDefault ? '<button type="button" class="cws-btn cws-btn--ghost" data-cwp-archive="' + esc(w.id) + '" data-cwp-name="' + esc(w.name) + '">Archive</button>' : '') +
        (!w.isOwner && !w.isDefault ? '<button type="button" class="cws-btn cws-btn--ghost" data-cwp-leave="' + esc(w.id) + '" data-cwp-name="' + esc(w.name) + '">Leave</button>' : '');
      return '<li class="cwp-ws' + (on ? ' is-on' : '') + '"><span class="cws-av cws-av--' + (w.isDefault || w.ownBusiness ? 'own' : 'client') + '" aria-hidden="true">' + esc(initials(w.name)) + '</span>' +
        '<div class="cwp-ws__b">' + name + (renaming ? '' : '<div class="cwp-ws__tags">' + tags + '</div>') + '</div><div class="cwp-ws__act">' + acts + '</div></li>';
    }).join('');
    var create = P.creating
      ? '<form class="cwp-inline cwp-new" data-cwp-createform><input class="cws-in" name="n" maxlength="80" required placeholder="Name, e.g. Bakery Bros" aria-label="Name of the new workspace"><button class="cws-btn cws-btn--pri" type="submit"' + (P.busy ? ' disabled' : '') + '>Create</button><button class="cws-btn cws-btn--ghost" type="button" data-cwp-cancel>Cancel</button></form>'
      : WS.teamOnly ? '' : '<button type="button" class="cws-btn" data-cwp-new>+ New workspace</button>';
    return '<div class="cwp-card"><div class="cwp-card__hd"><h2>Your workspaces</h2>' + create + '</div>' +
      '<ul class="cwp-list">' + rows + '</ul>' +
      '<p class="cwp-note">A workspace is one business: your own, or a client you advertise for. Its campaigns, brand, research and automations stay inside it. Credits always come from the plan of the workspace’s owner.' + (WS.teamOnly ? ' Workspaces of your own come with a CAMO plan of your own.' : '') + '</p></div>';
  }

  function roleSelect(name, value, label, extraAttr) {
    return '<select class="cws-in cws-in--sm" name="' + name + '" aria-label="' + esc(label) + '"' + (extraAttr || '') + '>' +
      ['editor', 'viewer', 'owner'].map(function (r) { return '<option value="' + r + '"' + (r === value ? ' selected' : '') + '>' + ROLE[r] + '</option>'; }).join('') + '</select>';
  }
  function invStatus(i) {
    var m = { pending: ['warn', 'Waiting'], expired: ['off', 'Expired'], accepted: ['ok', 'Accepted'], revoked: ['off', 'Revoked'] }[i.status] || ['off', i.status];
    return '<span class="cws-pill cws-pill--' + m[0] + '">' + esc(m[1]) + '</span>';
  }
  function deliveryNote(i) {
    if (i.status !== 'pending') return i.status === 'accepted' && i.acceptedAt ? 'Accepted ' + date(i.acceptedAt) : i.status === 'expired' ? 'Expired ' + date(i.expiresAt) : '';
    var d = String(i.delivery || '');
    var sent = /^sent:/.test(d);
    return (sent ? 'Email sent ' : 'Not emailed — share the link ') + date(i.lastSentAt || i.createdAt) + ' · valid until ' + date(i.expiresAt);
  }
  // Seats: people per workspace, the owner included, by the owner's plan
  // (server: services/pricing.js TEAM_SEATS; the server enforces them).
  function seatsLine(s) {
    if (!s) return '';
    var t = !s.active ? s.members + (s.members === 1 ? ' person' : ' people') + ' · the owner’s plan has ended'
      : s.used + ' of ' + s.max + ' seats used' + (s.pending ? ' · ' + s.pending + ' open invitation' + (s.pending === 1 ? '' : 's') : '');
    return '<p class="cwp-seats' + (s.active && s.available > 0 ? '' : ' is-full') + '" data-cwp-seats>' + esc(t) + '</p>';
  }
  function seatsFull(s) {
    if (!s || (s.active && s.available > 0)) return '';
    if (!s.active) return 'Your plan has ended, so you can’t invite anyone right now. Everyone already here keeps their seat. Extend your plan to invite again.';
    if (s.max <= 1) return (s.planName || 'Your') + ' plan is for one person. Team members come with the Monthly, Quarterly, Semi-Annual and Annual plans: up to 10 people per workspace, you included.';
    if (s.used > s.max) return 'This workspace has more people than your plan allows (' + s.used + ' of ' + s.max + '). Nobody is removed, but you can’t invite anyone until it fits again.';
    return 'All ' + s.max + ' seats are taken. Remove someone or revoke an open invitation to invite someone new.';
  }
  function teamHtml() {
    var w = wsById(P.teamWs) || WS.current || {};
    var manage = canManage(w);
    var sel = wsSelect('Team of');
    var top = '<div class="cwp-card__hd"><h2>Team · ' + esc(w.name || '') + '</h2>' + sel + '</div>';
    if (P.teamLoading && !P.members) return '<div class="cwp-card">' + top + '<p class="cwp-empty">Loading the team…</p></div>';
    if (P.memErr) return '<div class="cwp-card">' + top + '<p class="cwp-empty" role="alert">' + esc(P.memErr) + ' <button type="button" class="cws-btn" data-cwp-reload>Try again</button></p></div>';
    var members = (P.members || []).map(function (m) {
      var who = '<b>' + esc(m.name || m.email || 'Member') + '</b>' + (m.you ? ' <span class="cwp-muted">(you)</span>' : '') + (m.email && m.name ? '<span class="cwp-sub">' + esc(m.email) + '</span>' : '');
      var status = m.isPrimaryOwner ? 'Created this workspace' : 'Joined ' + date(m.joinedAt);
      var role = m.canChangeRole
        ? roleSelect('role', m.role, 'Role of ' + (m.name || m.email || 'member'), ' data-cwp-role="' + esc(m.userId) + '"')
        : '<span class="cws-pill cws-pill--off">' + esc(ROLE[m.role] || m.role) + '</span>';
      var rm = m.canRemove ? '<button type="button" class="cws-btn cws-btn--ghost" data-cwp-rm="' + esc(m.userId) + '" data-cwp-you="' + (m.you ? 1 : 0) + '" data-cwp-name="' + esc(m.name || m.email || '') + '">' + (m.you ? 'Leave' : 'Remove') + '</button>' : '';
      return '<li class="cwp-row"><span class="cws-av cws-av--person" aria-hidden="true">' + esc(initials(m.name || m.email)) + '</span><div class="cwp-row__b">' + who + '</div>' +
        '<div class="cwp-row__s"><span class="cws-pill cws-pill--ok">Active</span><span class="cwp-muted">' + esc(status) + '</span></div><div class="cwp-row__r">' + role + rm + '</div></li>';
    }).join('');
    var membersCard = '<div class="cwp-card">' + top + seatsLine(P.seats) +
      '<ul class="cwp-list cwp-list--rows" aria-label="Members">' + members + '</ul>' +
      '<dl class="cwp-roles">' + ['owner', 'editor', 'viewer'].map(function (r) { return '<div><dt>' + ROLE[r] + '</dt><dd>' + esc(ROLE_HINT[r]) + '</dd></div>'; }).join('') + '</dl>' +
      (manage ? '' : '<p class="cwp-note">Only an owner of this workspace can invite people and change roles.</p>') + '</div>';
    if (!manage) return membersCard;
    var link = P.lastLink && P.lastLink.ws === P.teamWs ? '<div class="cwp-link" role="status"><p><b>The email could not be sent</b> (' + esc(P.lastLink.why) + '). Share this personal link with ' + esc(P.lastLink.email) + ' yourself — it works once and expires in 7 days.</p><div class="cwp-inline"><input class="cws-in" readonly value="' + esc(P.lastLink.url) + '" aria-label="Invitation link" data-cwp-linkin><button type="button" class="cws-btn" data-cwp-copy>Copy link</button><button type="button" class="cws-btn cws-btn--ghost" data-cwp-linkx>Done</button></div></div>' : '';
    var inv = P.invErr ? '<p class="cwp-empty" role="alert">' + esc(P.invErr) + '</p>' :
      (P.invites && P.invites.length ? '<ul class="cwp-list cwp-list--rows" aria-label="Invitations">' + P.invites.map(function (i) {
        var acts = (i.status === 'pending' || i.status === 'expired') ? '<button type="button" class="cws-btn" data-cwp-resend="' + esc(i.id) + '">Resend</button><button type="button" class="cws-btn cws-btn--ghost" data-cwp-revoke="' + esc(i.id) + '" data-cwp-name="' + esc(i.email) + '">Revoke</button>' : '';
        return '<li class="cwp-row"><span class="cws-av cws-av--invite" aria-hidden="true">@</span><div class="cwp-row__b"><b>' + esc(i.email) + '</b><span class="cwp-sub">' + esc(ROLE[i.role] || i.role) + '</span></div>' +
          '<div class="cwp-row__s">' + invStatus(i) + '<span class="cwp-muted">' + esc(deliveryNote(i)) + '</span></div><div class="cwp-row__r">' + acts + '</div></li>';
      }).join('') + '</ul>' : '<p class="cwp-empty">No invitations yet.</p>');
    var full = seatsFull(P.seats);
    var plansBtn = full && P.seats && (!P.seats.active || P.seats.max <= 1) && wsById(P.teamWs) && (wsById(P.teamWs).isOwner || wsById(P.teamWs).isDefault) ? ' <button type="button" class="cws-btn" data-cwp-plans>See plans</button>' : '';
    var invite = '<div class="cwp-card"><div class="cwp-card__hd"><h2>Invite someone</h2></div>' +
      (full ? '<p class="cwp-note cwp-seats-full" role="status" data-cwp-full>' + esc(full) + plansBtn + '</p>' : '') +
      '<form class="cwp-inline cwp-invite" data-cwp-invite' + (full ? ' hidden' : '') + '><input class="cws-in" name="email" type="email" required autocomplete="off" placeholder="name@company.com" aria-label="Email address"><label class="cwp-sr" for="cwpInvRole">Role</label>' + roleSelect('role', 'editor', 'Role', ' id="cwpInvRole"') +
      '<button class="cws-btn cws-btn--pri" type="submit"' + (P.busy ? ' disabled' : '') + '>Send invitation</button></form>' +
      '<p class="cwp-note">They get an email with a link. No CAMO account yet? They sign up for free with that address, then accept. They don’t need a plan of their own: what they do here uses your credits.</p>' + link +
      '<h3 class="cwp-h3">Invitations</h3>' + inv + '</div>';
    return membersCard + invite;
  }

  function chatHtml() {
    var w = wsById(P.teamWs) || WS.current || {};
    var top = '<div class="cwp-card__hd"><h2>Team chat · ' + esc(w.name || '') + '</h2>' + wsSelect('Chat of') + '</div>';
    if (P.chatErr && !P.chat) return '<div class="cwp-card">' + top + '<p class="cwp-empty" role="alert">' + esc(P.chatErr) + '</p><p><button type="button" class="cws-btn" data-cwp-chat-retry>Try again</button></p></div>';
    return '<div class="cwp-card cwp-chat">' + top +
      '<ul class="cwp-chat__list" id="cwpChatList" aria-live="polite" aria-label="Messages">' + chatItems() + '</ul>' +
      '<form class="cwp-inline cwp-chat__f" data-cwp-chat><label class="cwp-sr" for="cwpChatIn">Message</label><input class="cws-in" id="cwpChatIn" name="m" maxlength="2000" autocomplete="off" placeholder="Write to everyone in ' + esc(w.name || 'this workspace') + '" required><button class="cws-btn cws-btn--pri" type="submit"' + (P.chatSending ? ' disabled' : '') + '>Send</button></form>' +
      '<p class="cwp-note cwp-chat__foot"><span id="cwpChatState" role="status" aria-live="polite">' + chatStatusHtml() + '</span><span>Only members of this workspace can read and write here.</span></p></div>';
  }

  function teamAct(promise, okMsg, after) {
    if (P.busy) return; P.busy = true; renderPage();
    return promise.then(function (r) {
      P.busy = false;
      if (!r.ok) { if (r.data && r.data.seats) P.seats = r.data.seats; toastMsg(errOf(r), 'err'); renderPage(); return r; }
      if (okMsg) toastMsg(okMsg, 'ok');
      if (after) after(r);
      loadTeam(); WS.refresh();
      return r;
    });
  }
  function onPageClick(e) {
    var b = e.target.closest('button'); if (!b) return;
    var g = function (a) { return b.getAttribute(a); };
    if (g('data-cwp-tab')) return setTab(g('data-cwp-tab'));
    if (b.hasAttribute('data-cwp-reload')) return loadTeam();
    if (b.hasAttribute('data-cwp-plans')) { if (typeof window.openPaywall === 'function') window.openPaywall(); return; }
    if (b.hasAttribute('data-cwp-chat-retry')) { P.chat = null; P.chatErr = null; renderPage(); return loadChat(); }
    if (b.hasAttribute('data-cwp-new')) { P.creating = true; renderPage(); var i = document.querySelector('[data-cwp-createform] input'); if (i) i.focus(); return; }
    if (b.hasAttribute('data-cwp-cancel')) { P.creating = false; P.renaming = null; renderPage(); return; }
    if (g('data-cwp-switch')) return WS.switchTo(g('data-cwp-switch'));
    if (g('data-cwp-team')) { P.teamWs = g('data-cwp-team'); P.members = null; P.invites = null; P.lastLink = null; return setTab('team', true); }
    if (g('data-cwp-rename')) { P.renaming = g('data-cwp-rename'); renderPage(); return; }
    if (g('data-cwp-archive')) {
      if (!confirmBox('Archive “' + g('data-cwp-name') + '”?\n\nIt disappears for everyone in it and its ad accounts are released for other workspaces. Its data is kept, not deleted.')) return;
      WS.archive(g('data-cwp-archive')).then(function (r) { if (!r.ok) toastMsg(errOf(r), 'err'); else { toastMsg('Workspace archived.', 'ok'); renderPage(); } });
      return;
    }
    if (g('data-cwp-leave')) {
      if (!confirmBox('Leave “' + g('data-cwp-name') + '”?\n\nYou lose access to it until someone invites you again.')) return;
      var id = g('data-cwp-leave'), me = window._currentUser && window._currentUser.id;
      if (!me) return;
      api('/api/workspaces/' + encodeURIComponent(id) + '/members/' + encodeURIComponent(me), { method: 'DELETE' }).then(function (r) {
        if (!r.ok) return toastMsg(errOf(r), 'err');
        if (WS.current && WS.current.id === id) WS.forbidden('You left the workspace. You’re back in your own business.');
        else { toastMsg('You left the workspace.', 'ok'); WS.refresh().then(renderPage); }
      });
      return;
    }
    var w = wsById(P.teamWs); var base = '/api/workspaces/' + encodeURIComponent(P.teamWs);
    if (g('data-cwp-rm')) {
      var you = g('data-cwp-you') === '1';
      if (!confirmBox(you ? 'Leave this workspace?' : 'Remove ' + (g('data-cwp-name') || 'this person') + ' from “' + (w ? w.name : '') + '”?\n\nTheir access ends right away. What they made stays in the workspace.')) return;
      return teamAct(api(base + '/members/' + encodeURIComponent(g('data-cwp-rm')), { method: 'DELETE' }), you ? 'You left the workspace.' : 'Removed from the workspace.', function () { if (you && WS.current && WS.current.id === P.teamWs) WS.forbidden('You left the workspace. You’re back in your own business.'); });
    }
    if (g('data-cwp-resend')) return teamAct(api(base + '/invitations/' + encodeURIComponent(g('data-cwp-resend')) + '/resend', { method: 'POST' }), null, inviteResult);
    if (g('data-cwp-revoke')) { if (!confirmBox('Revoke the invitation for ' + g('data-cwp-name') + '?\n\nThe link in their email stops working.')) return; return teamAct(api(base + '/invitations/' + encodeURIComponent(g('data-cwp-revoke')), { method: 'DELETE' }), 'Invitation revoked.'); }
    if (b.hasAttribute('data-cwp-copy')) {
      var inp = document.querySelector('[data-cwp-linkin]'); if (!inp) return;
      var done = function () { toastMsg('Link copied.', 'ok'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(inp.value).then(done, function () { inp.select(); });
      else { inp.select(); try { document.execCommand('copy'); done(); } catch (_) {} }
      return;
    }
    if (b.hasAttribute('data-cwp-linkx')) { P.lastLink = null; renderPage(); }
  }
  function inviteResult(r) {
    var d = r.data || {};
    var email = d.invitation && d.invitation.email;
    if (d.emailSent) { P.lastLink = null; toastMsg('Invitation emailed to ' + email + '.', 'ok'); return; }
    var why = { email_off: 'email sending is not switched on for this server', no_provider: 'no email provider is set up', resend_failed: 'the email provider refused it', smtp_failed: 'the mail server refused it', suppressed: 'this address bounced before or asked not to get email', error: 'an error occurred' }[d.delivery] || 'email is not available';
    P.lastLink = d.acceptUrl ? { ws: P.teamWs, url: d.acceptUrl, email: email, why: why } : null;
    toastMsg('Invitation created, but not emailed.', 'err');
  }
  function onPageSubmit(e) {
    var f = e.target; e.preventDefault();
    if (f.hasAttribute('data-cwp-createform')) {
      var n = f.n.value.trim(); if (!n || P.busy) return;
      P.busy = true;
      WS.create(n).then(function (r) { P.busy = false; if (!r.ok) { toastMsg(errOf(r), 'err'); renderPage(); return; } P.creating = false; toastMsg('Workspace “' + r.data.workspace.name + '” created.', 'ok'); WS.refresh().then(renderPage); });
      return;
    }
    var rid = f.getAttribute('data-cwp-renameform');
    if (rid) {
      var nn = f.n.value.trim(); if (!nn) return;
      WS.rename(rid, nn).then(function (r) { if (!r.ok) { toastMsg(errOf(r), 'err'); return; } P.renaming = null; toastMsg('Renamed to “' + ((r.data && r.data.workspace && r.data.workspace.name) || nn) + '”.', 'ok'); renderPage(); });
      return;
    }
    if (f.hasAttribute('data-cwp-invite')) {
      var email = f.email.value.trim(), role = f.role.value;
      if (role === 'owner' && !confirmBox('Invite ' + email + ' as Owner?\n\nOwners can invite and remove people and change everyone’s role, including yours if you aren’t the person who created the workspace.')) return;
      return teamAct(api('/api/workspaces/' + encodeURIComponent(P.teamWs) + '/invitations', { method: 'POST', body: JSON.stringify({ email: email, role: role }) }), null, inviteResult);
    }
    if (f.hasAttribute('data-cwp-chat')) {
      var text = f.m.value.trim(); if (!text || P.chatSending) return;
      P.chatSending = true;
      api('/api/workspaces/' + encodeURIComponent(P.teamWs) + '/messages', { method: 'POST', body: JSON.stringify({ body: text }) }).then(function (r) {
        P.chatSending = false;
        if (!r.ok) { toastMsg(r.status === 0 ? 'Not sent — you seem to be offline. Your text is still in the box.' : r.status === 503 ? 'Not sent — team chat isn’t available right now. Your text is still in the box.' : errOf(r), 'err'); return; }
        f.m.value = '';
        var mine = r.data.message;
        if (!(P.chat || []).some(function (m) { return m.id === mine.id; })) { P.chat = (P.chat || []).concat([mine]); renderChat(); }
        var inp = document.getElementById('cwpChatIn'); if (inp) inp.focus();
      });
    }
  }
  function onPageChange(e) {
    var s = e.target.closest('[data-cwp-role]');
    if (s) {
      var name = s.getAttribute('aria-label') || 'this person';
      if (s.value === 'owner' && !confirmBox('Make this person an Owner?\n\nOwners can invite and remove people and change roles.')) { renderPage(); return; }
      return teamAct(api('/api/workspaces/' + encodeURIComponent(P.teamWs) + '/members/' + encodeURIComponent(s.getAttribute('data-cwp-role')), { method: 'PATCH', body: JSON.stringify({ role: s.value }) }), 'Role changed to ' + ROLE[s.value] + '.');
    }
    var ws = e.target.closest('[data-cwp-wsel]');
    if (ws) { P.teamWs = ws.value; P.members = null; P.invites = null; P.lastLink = null; if (P.tab === 'chat') { P.chat = null; loadChat(); renderPage(); } else setTab('team', true); }
  }
  window.camoWorkspacePage = { open: openPage, isOpen: isOpen };

  // ══ 2. Ad Platforms: the open platform's logins and accounts ══════
  var A = { data: null, loading: false, error: null, busy: null };
  function host() {
    var panel = document.getElementById('bizPanelConnections'); if (!panel) return null;
    var el = document.getElementById('camoAccounts');
    if (!el) {
      el = document.createElement('section');
      el.id = 'camoAccounts'; el.className = 'cws-acc'; el.setAttribute('aria-label', 'Logins and ad accounts');
      var wrap = panel.querySelector('.con-wrap');
      panel.insertBefore(el, wrap ? wrap.nextSibling : null);
      el.addEventListener('click', onAccClick);
    }
    return el;
  }
  function loadAccounts() {
    if (!host()) return;
    A.loading = true; renderAccounts();
    api('/api/accounts').then(function (r) {
      A.loading = false;
      if (!r.ok) { A.error = errOf(r, 'Accounts couldn’t be loaded. Try again.'); A.data = null; }
      else { A.error = null; A.data = r.data; }
      renderAccounts();
      if (typeof window._adpPaintGrid === 'function') window._adpPaintGrid();
    });
  }
  function norm() {
    var d = A.data || {};
    d.connections = Array.isArray(d.connections) ? d.connections : [];
    d.workspaceAccounts = Array.isArray(d.workspaceAccounts) ? d.workspaceAccounts : [];
    d.connections.forEach(function (c) { c.accounts = Array.isArray(c.accounts) ? c.accounts : []; });
    return d;
  }
  // One line for the overview tile (js/adPlatforms.js).
  window._camoAccSummary = function (p) {
    if (!A.data) return '';
    var d = norm();
    var logins = d.connections.filter(function (c) { return c.platform === p && c.status !== 'revoked'; }).length;
    var here = d.workspaceAccounts.filter(function (a) { return a.platform === p; }).length;
    if (!logins && !here) return '';
    return logins + ' ' + (logins === 1 ? 'login' : 'logins') + ' · ' + here + ' ' + (here === 1 ? 'ad account' : 'ad accounts') + ' in this workspace';
  };
  function statusPill(s) {
    var map = { active: ['ok', 'Connected'], expired: ['warn', 'Login expired'], reauth: ['warn', 'Reconnect needed'], revoked: ['off', 'Disconnected'] };
    var m = map[s] || ['off', s || 'Unknown'];
    return '<span class="cws-pill cws-pill--' + m[0] + '">' + esc(m[1]) + '</span>';
  }
  function acctRow(a, linked, opts) {
    var canEdit = WS.canEdit();
    var where = linked
      ? (linked.isDefault ? '<span class="cws-pill cws-pill--acc">Default here</span>' : '<span class="cws-pill cws-pill--ok">In this workspace</span>')
      : a.workspace ? '<span class="cws-pill cws-pill--off" title="Used by another workspace">In ' + esc(a.workspace.name) + '</span>' : '<span class="cwp-muted">Not used</span>';
    var acts = '';
    if (canEdit && linked) acts = (linked.isDefault ? '' : '<button type="button" class="cws-btn" data-cws-default="' + esc(a.id) + '">Make default</button>') + '<button type="button" class="cws-btn cws-btn--ghost" data-cws-unlink="' + esc(a.id) + '" data-cws-name="' + esc(a.name) + '">Remove</button>';
    else if (canEdit && !a.workspace && opts.active && !a.unavailable) acts = '<button type="button" class="cws-btn" data-cws-link="' + esc(a.id) + '">Use in this workspace</button>';
    return '<li class="cws-li"><span class="cws-li__l"><b>' + esc(a.name) + '</b> <span class="cws-mono">' + esc(a.externalId) + '</span>' + (a.currency ? ' <span class="cwp-muted">' + esc(a.currency) + '</span>' : '') + (a.unavailable ? ' <span class="cws-pill cws-pill--warn">No longer reachable</span>' : '') + '</span>' +
      '<span class="cws-li__r">' + where + acts + '</span></li>';
  }
  function renderAccounts() {
    var el = host(); if (!el) return;
    var p = typeof window.orvAdpView === 'function' ? window.orvAdpView() : null;
    if (!p) { el.innerHTML = ''; return; }
    var cur = WS.current || {};
    var head = '<div class="cws-card__hd"><h3>Logins & ad accounts</h3><span class="cwp-muted">Workspace: ' + esc(cur.name || '') + '</span></div>';
    if (A.loading && !A.data) { el.innerHTML = '<div class="cws-card">' + head + '<p class="cws-empty">Loading accounts…</p></div>'; return; }
    if (A.error) { el.innerHTML = '<div class="cws-card">' + head + '<p class="cws-empty" role="alert">' + esc(A.error) + ' <button type="button" class="cws-btn" data-cws-reload>Try again</button></p></div>'; return; }
    var d = norm();
    var canEdit = WS.canEdit();
    var linkedById = {}; d.workspaceAccounts.forEach(function (a) { if (a.platform === p) linkedById[a.id] = a; });
    var conns = d.connections.filter(function (c) { return c.platform === p; });
    var shown = {};
    var logins = conns.map(function (c) {
      var active = c.status === 'active';
      c.accounts.forEach(function (a) { shown[a.id] = 1; });
      return '<div class="cws-login"><div class="cws-login__hd"><span><b>' + esc(c.login || (c.legacy ? 'Your earlier connection' : 'Connected login')) + '</b> ' + statusPill(c.status) + '<span class="cwp-muted"> · since ' + esc(date(c.connectedAt)) + '</span></span>' +
        (canEdit ? '<span class="cws-login__act">' + (c.status === 'active' || c.status === 'expired' ? '<button type="button" class="cws-btn cws-btn--ghost" data-cws-disconnect="' + esc(c.id) + '" data-cws-name="' + esc(c.login || LABEL[p]) + '">Disconnect login</button>' : '<button type="button" class="cws-btn" data-cws-connect="' + p + '">Reconnect</button>') + '</span>' : '') + '</div>' +
        (c.discoveryError ? '<p class="cws-warn">' + esc(LABEL[p]) + ' didn’t list the ad accounts for this login: ' + esc(c.discoveryError) + '</p>' : '') +
        (c.accounts.length ? '<ul class="cws-list">' + c.accounts.map(function (a) { return acctRow(a, linkedById[a.id], { active: active }); }).join('') + '</ul>' : '<p class="cws-empty">No ad accounts found for this login.</p>') + '</div>';
    }).join('');
    // Accounts in this workspace that come from a colleague's login.
    var others = d.workspaceAccounts.filter(function (a) { return a.platform === p && !shown[a.id]; });
    var colleague = others.length ? '<div class="cws-login"><div class="cws-login__hd"><span><b>Connected by a colleague</b></span></div><ul class="cws-list">' + others.map(function (a) {
      return acctRow({ id: a.id, name: a.name, externalId: a.externalId, unavailable: a.unavailable }, a, { active: true }).replace('</b> <span class="cws-mono">', '</b> <span class="cwp-muted">via ' + esc(a.connection && a.connection.login || 'their login') + '</span> <span class="cws-mono">');
    }).join('') + '</ul></div>' : '';
    var empty = !conns.length && !others.length ? '<p class="cws-empty">No ' + esc(LABEL[p]) + ' login is connected to your account yet.</p>' : '';
    var connect = canEdit ? '<div class="cws-acc__foot"><button type="button" class="cws-btn" data-cws-connect="' + p + '">' + (conns.length ? '+ Connect another ' + esc(LABEL[p]) + ' login' : 'Connect ' + esc(LABEL[p])) + '</button>' +
      (conns.length ? '<p class="cws-note">The platform signs you in with the login that is open in this browser. To add a different one, sign out there first (or use its account switcher).</p>' : '') + '</div>' : '<p class="cws-note">You can view this workspace; only owners and editors change its ad accounts.</p>';
    el.innerHTML = '<div class="cws-card">' + head + '<p class="cws-sub">The default account is used for new campaigns in this workspace; with several, CAMO asks which one when you publish. A campaign always stays on the ad account it was published to.</p>' + empty + logins + colleague + connect + '</div>';
  }
  function act(key, promise, okMsg) {
    if (A.busy) return; A.busy = key;
    return promise.then(function (r) {
      A.busy = null;
      if (!r.ok) { toastMsg(errOf(r), 'err'); return r; }
      if (okMsg) toastMsg(okMsg, 'ok');
      if (window.orvWorkspace && window.orvWorkspace._clearApiCache) window.orvWorkspace._clearApiCache();
      if (typeof window.initIntegrations === 'function' && !_inInit) { var v = window.orvAdpView && window.orvAdpView(); _inInit = true; try { window.initIntegrations(); } finally { _inInit = false; } if (v && window.orvAdpOpen) window.orvAdpOpen(v); }
      loadAccounts();
      return r;
    });
  }
  var _inInit = false;
  function onAccClick(e) {
    var b = e.target.closest('button'); if (!b) return;
    var g = function (a) { return b.getAttribute(a); };
    if (b.hasAttribute('data-cws-reload')) return loadAccounts();
    if (g('data-cws-default')) return act('d', api('/api/accounts/default', { method: 'POST', body: JSON.stringify({ adAccountId: g('data-cws-default') }) }), 'Default ad account changed. Existing campaigns keep their own account.');
    if (g('data-cws-unlink')) { if (!confirmBox('Remove “' + g('data-cws-name') + '” from this workspace?\n\nCampaigns published to it keep it as their account; they can’t be changed from CAMO until it is added again.')) return; return act('u', api('/api/accounts/unlink', { method: 'POST', body: JSON.stringify({ adAccountId: g('data-cws-unlink') }) }), 'Removed from this workspace.'); }
    if (g('data-cws-link')) return act('l', api('/api/accounts/link', { method: 'POST', body: JSON.stringify({ adAccountId: g('data-cws-link') }) }), 'Ad account added to this workspace.');
    if (g('data-cws-connect')) { if (typeof window.conConnect === 'function') window.conConnect(g('data-cws-connect')); return; }
    if (g('data-cws-disconnect')) { if (!confirmBox('Disconnect the login “' + g('data-cws-name') + '”?\n\nCAMO removes its access. Its ad accounts stay listed, and campaigns on them can be managed again after you reconnect the same login. Other logins are not affected.')) return; return act('x', api('/api/accounts/connections/' + encodeURIComponent(g('data-cws-disconnect')) + '/disconnect', { method: 'POST' }), 'Login disconnected.'); }
  }
  // Loaded whenever the Ad Platforms page loads its cards; drawn for the open platform.
  function hookIntegrations() {
    var orig = window.initIntegrations;
    if (typeof orig !== 'function' || orig._cws) return false;
    var wrapped = function () { var out = orig.apply(this, arguments); if (!_inInit) loadAccounts(); return out; };
    wrapped._cws = true;
    window.initIntegrations = wrapped;
    return true;
  }
  document.addEventListener('adp:view', function () { if (!A.data && !A.loading) loadAccounts(); else renderAccounts(); });
  // Kept for older callers: Ad Platforms.
  window.camoOpenAccounts = function () { if (typeof window._orvOpenPlatforms === 'function') window._orvOpenPlatforms(); };

  // ══ 3. Publishing: the campaign's ad account ══════════════════════
  var PUB = /^\/api\/publish\/(meta|google|tiktok|pinterest|snapchat)$/;
  function campaignOf(id) { var list = typeof window._orvGetCampaigns === 'function' ? (window._orvGetCampaigns() || []) : []; return list.filter(function (c) { return c.id === id; })[0] || null; }
  function rememberTarget(campId, platform, acc) {
    var c = campaignOf(campId); if (!c) return;
    c.targets = Object.assign({}, c.targets || {});
    c.targets[platform] = { adAccountId: acc.id, externalId: acc.externalId || null, name: acc.name || null };
    if (typeof window._saveCamps === 'function') window._saveCamps();
  }
  function pickAccount(platform, accounts, why) {
    return new Promise(function (resolve) {
      var ov = document.createElement('div');
      ov.className = 'cws-modal'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'cwsPickT');
      ov.innerHTML = '<div class="cws-modal__card"><h3 id="cwsPickT">Which ' + esc(LABEL[platform] || platform) + ' ad account?</h3>' +
        '<p class="cws-sub">' + esc(why || ('This workspace (' + (WS.label() || 'current') + ') has more than one ' + (LABEL[platform] || platform) + ' ad account. The campaign is published to the one you choose and stays with it — pausing, editing and statistics always use this account.')) + '</p>' +
        '<ul class="cws-pick">' + accounts.map(function (a, i) {
          return '<li><label class="cws-pick__o"><input type="radio" name="cwsAcc" value="' + i + '"' + (a.isDefault ? ' checked' : '') + (a.reconnect ? ' disabled' : '') + '><span><b>' + esc(a.name || a.externalId) + '</b> <span class="cws-mono">' + esc(a.externalId || '') + '</span>' + (a.currency ? ' <span class="cws-muted">' + esc(a.currency) + '</span>' : '') + (a.isDefault ? ' <span class="cws-pill cws-pill--acc">Default</span>' : '') + (a.reconnect ? ' <span class="cws-pill cws-pill--warn">Reconnect needed</span>' : '') + '</span></label></li>';
        }).join('') + '</ul>' +
        '<div class="cws-modal__act"><button type="button" class="cws-btn cws-btn--ghost" data-x>Cancel</button><button type="button" class="cws-btn cws-btn--pri" data-ok>Publish to this account</button></div></div>';
      document.body.appendChild(ov);
      var done = function (v) { ov.remove(); document.removeEventListener('keydown', onKey); resolve(v); };
      var onKey = function (e) { if (e.key === 'Escape') done(null); };
      document.addEventListener('keydown', onKey);
      ov.addEventListener('click', function (e) {
        if (e.target === ov || e.target.closest('[data-x]')) return done(null);
        if (e.target.closest('[data-ok]')) { var r = ov.querySelector('input[name="cwsAcc"]:checked'); if (!r) { toastMsg('Choose an ad account first.', 'err'); return; } done(accounts[+r.value]); }
      });
      var first = ov.querySelector('input[name="cwsAcc"]:checked') || ov.querySelector('input[name="cwsAcc"]:not([disabled])'); if (first) first.focus();
    });
  }
  window.camoPickAccount = pickAccount;
  function hookPublish() {
    var orig = window.apiFetch;
    if (typeof orig !== 'function' || orig._cwsPub) return false;
    var wrapped = function (path, options) {
      var m = PUB.exec(String(path));
      var method = String((options && options.method) || 'GET').toUpperCase();
      if (!m || method !== 'POST' || !options || typeof options.body !== 'string') return orig.apply(this, arguments);
      var platform = m[1], body;
      try { body = JSON.parse(options.body); } catch (_) { return orig.apply(this, arguments); }
      var self = this;
      var camp = body.campId ? campaignOf(body.campId) : null;
      var saved = camp && camp.targets && camp.targets[platform];
      if (!body.adAccountId && saved && saved.adAccountId) body.adAccountId = saved.adAccountId;
      var send = function (b) { return orig.call(self, path, Object.assign({}, options, { body: JSON.stringify(b) })); };
      return send(body).then(function (r) {
        var code = r && r.data && r.data.code;
        if (r && r.status === 409 && (code === 'ACCOUNT_REQUIRED' || code === 'ACCOUNT_NOT_IN_WORKSPACE') && Array.isArray(r.data.accounts) && r.data.accounts.length) {
          var why = code === 'ACCOUNT_NOT_IN_WORKSPACE' ? 'The ad account chosen for this campaign is no longer part of this workspace. Choose the account to publish to.' : null;
          return pickAccount(platform, r.data.accounts, why).then(function (acc) {
            if (!acc) return { ok: false, status: 409, data: { ok: false, code: 'ACCOUNT_REQUIRED', error: 'Choose an ad account to publish this campaign. Nothing was published.' } };
            if (body.campId) rememberTarget(body.campId, platform, acc);
            return send(Object.assign({}, body, { adAccountId: acc.id }));
          });
        }
        return r;
      });
    };
    wrapped._cwsPub = true;
    // keep other wrappers' markers (e.g. the de-duplication layer)
    Object.keys(orig).forEach(function (k) { if (!(k in wrapped)) wrapped[k] = orig[k]; });
    window.apiFetch = wrapped;
    return true;
  }

  // ══ 4. Accepting an invitation ════════════════════════════════════
  var INV = { shown: false };
  function signedIn() { return !!(window._currentUser || (typeof _currentUser !== 'undefined' && _currentUser)) && !document.body.classList.contains('guest-mode'); }
  function inviteDialog(html, buttons) {
    var ov = document.createElement('div');
    ov.className = 'cws-modal cws-modal--top'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'cwsInvT');
    ov.innerHTML = '<div class="cws-modal__card">' + html + '<div class="cws-modal__act">' + buttons + '</div></div>';
    document.body.appendChild(ov);
    var f = ov.querySelector('[data-ok]') || ov.querySelector('button'); if (f) f.focus();
    return ov;
  }
  function checkInvite() {
    var token = WS.pendingInvite && WS.pendingInvite();
    if (!token || INV.shown || !signedIn()) return;
    INV.shown = true;
    api('/api/invitations/' + encodeURIComponent(token)).then(function (r) {
      if (!r.ok || !r.data || !r.data.invitation) {
        WS.clearInvite();
        if (r.status !== 0) inviteDialog('<h3 id="cwsInvT">Invitation not valid</h3><p class="cws-sub">' + esc(errOf(r, 'This invitation link is not valid.')) + ' Ask the person who invited you for a new one.</p>', '<button type="button" class="cws-btn cws-btn--pri" data-x>OK</button>').addEventListener('click', function (e) { if (e.target.closest('button')) e.currentTarget.remove(); });
        return;
      }
      var i = r.data.invitation;
      var close = function (ov) { ov.remove(); };
      if (i.alreadyMember) { WS.clearInvite(); toastMsg('You’re already a member of ' + (i.workspaceName || 'that workspace') + '.', 'ok'); return; }
      if (i.status !== 'pending') {
        WS.clearInvite();
        var msg = i.status === 'expired' ? 'This invitation has expired.' : i.status === 'accepted' ? 'This invitation was already used.' : 'This invitation was withdrawn.';
        var ov0 = inviteDialog('<h3 id="cwsInvT">' + esc(i.workspaceName || 'Workspace invitation') + '</h3><p class="cws-sub">' + esc(msg) + ' Ask ' + esc(i.inviterName || 'the person who invited you') + ' for a new one.</p>', '<button type="button" class="cws-btn cws-btn--pri" data-x>OK</button>');
        ov0.addEventListener('click', function (e) { if (e.target.closest('button')) close(ov0); });
        return;
      }
      if (i.emailMatches === false) {
        var ov1 = inviteDialog('<h3 id="cwsInvT">This invitation is for another address</h3><p class="cws-sub">' + esc(i.inviterName || 'Someone') + ' invited <b>' + esc(i.email) + '</b> to ' + esc(i.workspaceName || 'a workspace') + '. Sign in with that address to accept it.</p>', '<button type="button" class="cws-btn cws-btn--ghost" data-later>Later</button><button type="button" class="cws-btn cws-btn--pri" data-x>Dismiss invitation</button>');
        ov1.addEventListener('click', function (e) { if (e.target.closest('[data-x]')) { WS.clearInvite(); close(ov1); } else if (e.target.closest('[data-later]')) close(ov1); });
        return;
      }
      var ov = inviteDialog('<h3 id="cwsInvT">Join ' + esc(i.workspaceName || 'the workspace') + '?</h3>' +
        '<p class="cws-sub">' + esc(i.inviterName || 'Someone') + ' invited you as <b>' + esc(ROLE[i.role] || i.role) + '</b> — ' + esc((ROLE_HINT[i.role] || '').toLowerCase()) + '. You don’t need a plan of your own: work in this workspace uses its owner’s credits.</p>',
        '<button type="button" class="cws-btn cws-btn--ghost" data-no>Not now</button><button type="button" class="cws-btn cws-btn--pri" data-ok>Accept and open</button>');
      ov.addEventListener('click', function (e) {
        if (e.target.closest('[data-no]')) { close(ov); return; }
        var ok = e.target.closest('[data-ok]'); if (!ok) return;
        ok.disabled = true;
        api('/api/invitations/accept', { method: 'POST', body: JSON.stringify({ token: token }) }).then(function (a) {
          if (!a.ok) { ok.disabled = false; toastMsg(errOf(a), 'err'); if (a.status === 410 || a.status === 404) { WS.clearInvite(); close(ov); } return; }
          WS.clearInvite();
          var w = a.data.workspace || {};
          WS.switchToId(w.id, w.name);
        });
      });
    });
  }

  // ── boot ──
  function start() {
    hookPublish();
    if (!hookIntegrations()) { var tries = 0; (function again() { if (!hookIntegrations() && ++tries < 40) setTimeout(again, 250); })(); }
    var note = WS.takeNotice(); if (note) setTimeout(function () { toastMsg(note, 'ok'); }, 600);
    WS.onChange(function () { if (isOpen()) renderPage(); if (document.getElementById('camoAccounts')) renderAccounts(); });
    // Back to this tab: fetch anything missed (the live connection may have slept).
    document.addEventListener('visibilitychange', function () { if (!document.hidden && isOpen() && P.tab === 'chat' && P.chat) loadChat(true); });
    // Signed in (now or later — sign-up and email confirmation can take a
    // while): load the workspaces, then look for a remembered invitation.
    (function wait() { if (signedIn()) { WS.load(); setTimeout(checkInvite, 1500); } else setTimeout(wait, 1000); })();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
