// ════════════════════════════════════════════════════════════════
// Pricing page: the currency selector.
//
// Reads the ONE plan configuration in js/plans.js through the [data-eur]
// amounts the plan cards and the comparison table carry; nothing here
// defines a price. ("Create Your Own Plan", a recommender across five
// plans, was removed on 2026-12-18: there are two plans now.)
//
// Currency selector — display only. Prices are converted from EUR with the
// ECB rates from GET /api/exchange-rates (cached by the server for 12 h and
// in this browser for 12 h; fetched only once a visitor picks a currency
// other than EUR). Checkout always charges the EUR price: only a plan id is
// ever sent, never an amount or a currency.
// ════════════════════════════════════════════════════════════════
(function (root) {
  'use strict';

  // ── Currencies (add one here: the ECB publishes rates for ~30) ──────
  // symbolAfter: written after the number ("336 kr"); space: between the
  // symbol and the number ("CHF 31").
  var ORV_CURRENCIES = [
    { code: 'EUR', name: 'Euro',              symbol: '€',   locale: 'en-IE' },
    { code: 'USD', name: 'US Dollar',         symbol: '$',   locale: 'en-US' },
    { code: 'GBP', name: 'British Pound',     symbol: '£',   locale: 'en-GB' },
    { code: 'CHF', name: 'Swiss Franc',       symbol: 'CHF', locale: 'de-CH', space: true },
    { code: 'CAD', name: 'Canadian Dollar',   symbol: 'C$',  locale: 'en-CA' },
    { code: 'AUD', name: 'Australian Dollar', symbol: 'A$',  locale: 'en-AU' },
    { code: 'INR', name: 'Indian Rupee',      symbol: '₹',   locale: 'en-IN' },
    { code: 'JPY', name: 'Japanese Yen',      symbol: '¥',   locale: 'ja-JP' },
    { code: 'SEK', name: 'Swedish Krona',     symbol: 'kr',  locale: 'sv-SE', symbolAfter: true },
    { code: 'NOK', name: 'Norwegian Krone',   symbol: 'kr',  locale: 'nb-NO', symbolAfter: true },
    { code: 'DKK', name: 'Danish Krone',      symbol: 'kr',  locale: 'da-DK', symbolAfter: true },
    { code: 'PLN', name: 'Polish Zloty',      symbol: 'zł',  locale: 'pl-PL', symbolAfter: true }
  ];
  var FX_CACHE_KEY = 'orv_fx_rates_v1';
  var FX_CHOICE_KEY = 'orv_display_currency';
  var FX_TTL_MS = 12 * 60 * 60 * 1000;

  function currency(code) {
    for (var i = 0; i < ORV_CURRENCIES.length; i++) if (ORV_CURRENCIES[i].code === code) return ORV_CURRENCIES[i];
    return null;
  }

  // The plan cards' own EUR format ("€29", "€23.83"): EUR is never converted.
  function formatEur(n) { return '€' + (Math.round(n) === n ? String(n) : n.toFixed(2)); }

  // An approximate amount in another currency, whole units, "≈ $33".
  function formatApprox(eur, code, rates) {
    var c = currency(code);
    if (!c || code === 'EUR' || !rates || !(rates[code] > 0)) return formatEur(eur);
    var amount = Math.round(eur * rates[code]);
    var num;
    try { num = new Intl.NumberFormat(c.locale, { maximumFractionDigits: 0 }).format(amount); }
    catch (_) { num = String(amount); }
    var s = c.symbolAfter ? num + ' ' + c.symbol : c.symbol + (c.space ? ' ' : '') + num;
    return '≈ ' + s;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { formatApprox: formatApprox, formatEur: formatEur, ORV_CURRENCIES: ORV_CURRENCIES, FX_TTL_MS: FX_TTL_MS };
    return;
  }
  if (!root.document) return;

  // ── Browser ─────────────────────────────────────────────────────────
  var doc = root.document;
  var state = { currency: 'EUR', rates: null, ratesDate: null };

  function store(key, val) { try { if (val == null) root.localStorage.removeItem(key); else root.localStorage.setItem(key, JSON.stringify(val)); } catch (_) {} }
  function load(key) { try { return JSON.parse(root.localStorage.getItem(key) || 'null'); } catch (_) { return null; } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // Rates: this browser's copy (12 h), else one request to the backend.
  var _ratesPromise = null;
  function getRates() {
    var cached = load(FX_CACHE_KEY);
    if (cached && cached.rates && Date.now() - (cached.at || 0) < FX_TTL_MS) return Promise.resolve(cached);
    if (_ratesPromise) return _ratesPromise;
    if (typeof API_BASE_URL === 'undefined' || typeof fetch !== 'function') return Promise.reject(new Error('no API'));
    _ratesPromise = fetch(API_BASE_URL + '/api/exchange-rates', { credentials: 'omit' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) {
        if (!j || j.base !== 'EUR' || !j.rates) throw new Error('bad rates');
        var v = { at: Date.now(), date: j.date, rates: j.rates };
        store(FX_CACHE_KEY, v);
        return v;
      })
      .finally(function () { _ratesPromise = null; });
    return _ratesPromise;
  }

  // Rewrite every [data-eur] amount on the pricing page.
  function applyCurrency(scope) {
    var els = (scope || doc).querySelectorAll('[data-eur]');
    for (var i = 0; i < els.length; i++) {
      var eur = Number(els[i].getAttribute('data-eur'));
      if (!isFinite(eur)) continue;
      var text = state.currency === 'EUR' ? formatEur(eur) : formatApprox(eur, state.currency, state.rates);
      // Small inline amounts (a card's "per month" line) skip the "≈ " so the
      // line keeps its width; the price above and the note mark it as an estimate.
      if (els[i].closest && els[i].closest('.ov-pc-sub')) text = text.replace(/^≈ /, '');
      els[i].textContent = text;
    }
    var note = doc.getElementById('orvCurNote');
    if (note) {
      note.textContent = 'Prices in other currencies are estimates. All payments are processed in EUR.'
        + (state.currency !== 'EUR' && state.ratesDate ? ' Rates: European Central Bank, ' + state.ratesDate + '.' : '');
    }
  }

  function setCurrency(code, select) {
    var msg = doc.getElementById('orvCurMsg');
    if (msg) msg.textContent = '';
    if (code === 'EUR' || !currency(code)) {
      state.currency = 'EUR';
      store(FX_CHOICE_KEY, null);
      if (select) select.value = 'EUR';
      applyCurrency();
      return;
    }
    getRates().then(function (r) {
      if (!(r.rates[code] > 0)) throw new Error('no rate for ' + code);
      state.currency = code; state.rates = r.rates; state.ratesDate = r.date;
      store(FX_CHOICE_KEY, code);
      applyCurrency();
    }).catch(function () {
      // EUR always works: fall back to it and say why.
      state.currency = 'EUR';
      store(FX_CHOICE_KEY, null);
      if (select) select.value = 'EUR';
      if (msg) msg.textContent = 'Exchange rates are unavailable right now, so prices are shown in EUR.';
      applyCurrency();
    });
  }

  function mountCurrency() {
    var box = doc.getElementById('orvCurrency');
    if (!box) return;
    box.innerHTML =
      '<label class="orv-cur-label" for="orvCurSelect">Currency</label>' +
      '<span class="orv-cur-select-wrap"><select id="orvCurSelect" class="orv-cur-select">' +
      ORV_CURRENCIES.map(function (c) { return '<option value="' + c.code + '">' + c.code + ' – ' + esc(c.name) + ' (' + esc(c.symbol) + ')</option>'; }).join('') +
      '</select></span>' +
      '<p class="orv-cur-note" id="orvCurNote">Prices in other currencies are estimates. All payments are processed in EUR.</p>' +
      '<p class="orv-cur-msg" id="orvCurMsg" role="status" aria-live="polite"></p>';
    var select = doc.getElementById('orvCurSelect');
    select.addEventListener('change', function () { setCurrency(select.value, select); });
    var saved = load(FX_CHOICE_KEY);
    if (saved && saved !== 'EUR' && currency(saved)) { select.value = saved; setCurrency(saved, select); }
  }

  function init() {
    mountCurrency();
    // The plan cards are (re)drawn by renderLPPricingCards: keep their prices
    // in the chosen currency whenever that happens.
    var grid = doc.getElementById('lpPricingGrid');
    if (grid && typeof MutationObserver === 'function') new MutationObserver(function () { if (state.currency !== 'EUR') applyCurrency(grid); }).observe(grid, { childList: true });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();

  root.orvPricingPlanner = { setCurrency: setCurrency, state: state };
})(typeof window !== 'undefined' ? window : this);
