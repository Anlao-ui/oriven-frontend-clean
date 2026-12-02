/* ════════════════════════════════════════════════════════════════
   Settings → Your assistant: see and change the personal assistant.
   The account's assistant lives on the server (GET /api/agent); changing it
   is PUT /api/agent { agentId, change: true } — only the signed-in account
   is written. The widget (js/orivenAgent.js) reloads it right after.
   ════════════════════════════════════════════════════════════════ */
(function () {
  if (window.orvAssistantSettings) return;
  var S = { data: null, pick: null, busy: false, msg: '' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function panel() { return document.getElementById('smdp-assistant'); }
  function glyph(id) { return window.orvAgent && window.orvAgent.glyph ? window.orvAgent.glyph(id, 'orv-asset-glyph') : ''; }

  function paint() {
    var el = panel(); if (!el) return;
    var head = '<div class="smd-panel-hd"><div class="smd-panel-title">Your assistant</div></div>';
    if (!S.data) { el.innerHTML = head + '<p class="orv-ast__m" role="status">' + esc(S.msg || 'Loading your assistant…') + '</p>'; return; }
    var cur = S.data.assigned ? S.data.agent.id : null, pick = S.pick || cur;
    el.innerHTML = head +
      '<p class="orv-ast__lede">' + (cur ? 'Your personal assistant is <b>' + esc(S.data.agent.name) + '</b>. All six can do everything in OrivenAI; they differ in focus and voice. You can switch at any time — your conversations and work stay.' : 'You haven’t chosen an assistant yet. Pick the one that suits you.') + '</p>' +
      '<div class="orv-ast__list" role="radiogroup" aria-label="Assistants">' + (S.data.agents || []).map(function (a) {
        var on = a.id === pick;
        return '<button type="button" role="radio" aria-checked="' + on + '" class="orv-ast__a' + (on ? ' is-on' : '') + '" data-ast="' + esc(a.id) + '" style="--ac:' + esc(a.color) + '">' +
          '<span class="orv-ast__g">' + glyph(a.id) + '</span><span class="orv-ast__t"><b>' + esc(a.name) + (a.id === cur ? ' <em>Current</em>' : '') + '</b><span>' + esc(a.role) + '</span><span class="orv-ast__tone">' + esc(a.tone) + '</span></span></button>';
      }).join('') + '</div>' +
      '<div class="orv-ast__act"><button type="button" class="orv-ast__btn" data-ast-save' + (!pick || pick === cur || S.busy ? ' disabled' : '') + '>' +
        (S.busy ? 'Saving…' : pick && pick !== cur ? 'Switch to ' + esc(((S.data.agents || []).filter(function (a) { return a.id === pick; })[0] || {}).name || '') : 'This is your assistant') + '</button>' +
        '<span class="orv-ast__m" role="status" aria-live="polite">' + esc(S.msg) + '</span></div>';
  }

  function load() {
    S.data = null; S.msg = ''; paint();
    if (typeof apiFetch !== 'function') return;
    apiFetch('/api/agent').then(function (r) {
      if (r && r.ok && r.data && r.data.agent) { S.data = r.data; S.pick = null; }
      else S.msg = (r && r.data && r.data.error) || 'Couldn’t load your assistant. Please try again.';
      paint();
    }).catch(function () { S.msg = 'Couldn’t reach OrivenAI. Check your connection and try again.'; paint(); });
  }

  function save() {
    var id = S.pick; if (!id || S.busy) return;
    S.busy = true; S.msg = ''; paint();
    apiFetch('/api/agent', { method: 'PUT', body: JSON.stringify({ agentId: id, change: true }) }).then(function (r) {
      S.busy = false;
      if (r && r.ok && r.data && r.data.agent) {
        S.data.agent = r.data.agent; S.data.assigned = true; S.pick = null; S.msg = r.data.agent.name + ' is now your assistant.';
        if (window.orvAgent) window.orvAgent.load(true);
      } else S.msg = (r && r.data && r.data.error) || 'Couldn’t save that. Please try again.';
      paint();
    }).catch(function () { S.busy = false; S.msg = 'Couldn’t reach OrivenAI. Check your connection and try again.'; paint(); });
  }

  document.addEventListener('click', function (e) {
    var el = panel(); if (!el || !el.contains(e.target)) return;
    var a = e.target.closest('[data-ast]');
    if (a) { S.pick = a.getAttribute('data-ast'); S.msg = ''; paint(); var b = el.querySelector('[data-ast="' + S.pick + '"]'); if (b) b.focus(); return; }
    if (e.target.closest('[data-ast-save]')) save();
  });

  window.orvAssistantSettings = { render: load };
})();
