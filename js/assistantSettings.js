/* ════════════════════════════════════════════════════════════════
   Settings → Your assistant: CAMO, the one assistant every account has.
   Nothing to choose or change; this page says who it is and what it does
   (js/orivenAgent.js holds the same description).
   ════════════════════════════════════════════════════════════════ */
(function () {
  if (window.orvAssistantSettings) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function render() {
    var el = document.getElementById('smdp-assistant'); if (!el) return;
    var a = (window.orvAgent && window.orvAgent.current && window.orvAgent.current()) || { name: 'CAMO', tone: 'Clear, practical and honest.', strengths: [] };
    var logo = window.orvAgent && window.orvAgent.glyph ? window.orvAgent.glyph('camo', 'orv-asset-glyph') : '';
    el.innerHTML = '<div class="smd-panel-hd"><div class="smd-panel-title">Your assistant</div></div>' +
      '<div class="orv-ast__one"><span class="orv-ast__g">' + logo + '</span><div class="orv-ast__t"><b>' + esc(a.name) + '</b><span class="orv-ast__tone">' + esc(a.tone || '') + '</span></div></div>' +
      '<p class="orv-ast__lede">CAMO is your AI assistant. It is always there, in every section, and can help with everything in CAMO: research, ads, launching, your numbers and automations. Open it with the CAMO button at the bottom of the screen.</p>' +
      ((a.strengths || []).length ? '<ul class="orv-ast__list orv-ast__list--plain">' + a.strengths.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '');
  }
  window.orvAssistantSettings = { render: render };
})();
