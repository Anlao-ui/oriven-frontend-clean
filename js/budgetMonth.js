// ════════════════════════════════════════════════════════════════
// What a daily budget comes to in a month, live under every daily budget
// field: "5 a day is about 152 a month". A field takes part with
// data-bud-day on the input and orvBudgetMonth.note(value, currency) as the
// line after it (same field box). Empty or invalid amount: no line.
// 30.4 = the average number of days in a month (the ad platforms' own figure).
// ════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  // EN, NL, DE, FR, ES, PT (js/launchI18n.js)
  window.orvTx.register({
    bud_month: ['{day} a day is about {month} a month.', '{day} per dag is ongeveer {month} per maand.', '{day} pro Tag sind etwa {month} im Monat.', '{day} par jour, soit environ {month} par mois.', '{day} al día son unos {month} al mes.', '{day} por dia são cerca de {month} por mês.']
  });
  function money(n, cur, l) {
    var dec = n % 1 ? 2 : 0, o = { minimumFractionDigits: dec, maximumFractionDigits: dec };
    try { if (/^[A-Z]{3}$/.test(cur || '')) return new Intl.NumberFormat(l, Object.assign({ style: 'currency', currency: cur }, o)).format(n); } catch (_) {}
    return new Intl.NumberFormat(l, o).format(n);
  }
  function text(value, cur) {
    var n = parseFloat(String(value == null ? '' : value).replace(',', '.'));
    if (!isFinite(n) || n <= 0) return '';
    var l = (typeof CURRENT_LANG === 'string' && CURRENT_LANG) || 'en', c = String(cur || '').toUpperCase();
    return window.orvTx('bud_month', { day: money(n, c, l), month: money(Math.round(n * 30.4), c, l) });
  }
  function note(value, cur) {
    var t = text(value, cur);
    return '<p class="bud-month" data-bud-month data-cur="' + String(cur || '').replace(/[^A-Za-z]/g, '') + '" aria-live="polite"' + (t ? '' : ' hidden') + '>' + t + '</p>';
  }
  // Repaints the line that belongs to this input (cur: optional new currency).
  function refresh(input, cur) {
    var box = input && input.closest('form, .crm-f, .cst-fld, .ocs-ed-body, [data-bud-box]');
    var p = box && box.querySelector('[data-bud-month]');
    if (!p) return;
    if (cur) p.setAttribute('data-cur', cur);
    var t = text(input.value, p.getAttribute('data-cur'));
    p.textContent = t; p.hidden = !t;
  }
  document.addEventListener('input', function (e) {
    if (e.target && e.target.matches && e.target.matches('[data-bud-day]')) refresh(e.target);
  });
  window.orvBudgetMonth = { text: text, note: note, refresh: refresh };
})();
