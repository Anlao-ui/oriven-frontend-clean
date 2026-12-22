// CAMO Ad Copy Checker (/ad-copy-checker/) — rules and page behaviour.
//
// Everything runs in the browser: no request is made and nothing is stored.
// check(platform, values) is pure (tests/ad-copy-checker.test.js runs it in
// Node). Results are written with textContent, never as HTML. The tool has the
// class ph-no-capture so the optional visitor analytics can't record the copy.
//
// Levels: 'fix'  = over a hard limit, or against a rule the platform publishes
//         'warn' = accepted, but cut off or likely to be questioned
//         'tip'  = a writing suggestion; our opinion, not a platform rule
// Limits and rules were read in the platforms' own docs on 2026-12-18 (sources
// on the page: tools/seo/pages/18-ad-copy-checker.js).
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.camoAdCopyChecker = api; api.mount(root.document); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PLATFORMS = {
    google: { name: 'Google Ads', fields: [
      { id: 'headlines', label: 'Headlines', one: 'Headline', list: true, limit: 30, hard: true, min: 3, max: 15, rows: 5, hint: 'One per line, 3 to 15. Up to 30 characters each.' },
      { id: 'descriptions', label: 'Descriptions', one: 'Description', list: true, limit: 90, hard: true, min: 2, max: 4, rows: 4, hint: 'One per line, 2 to 4. Up to 90 characters each.' } ] },
    meta: { name: 'Meta (Facebook and Instagram)', fields: [
      { id: 'primary', label: 'Primary text', limit: 150, rows: 5, hint: 'Meta recommends 50 to 150 characters for Feed image ads.' },
      { id: 'headline', label: 'Headline', limit: 27, rows: 1, hint: 'Meta recommends up to 27 characters.' } ] },
    tiktok: { name: 'TikTok Ads', fields: [
      { id: 'caption', label: 'Caption', rows: 3, hint: 'TikTok shows up to 4 lines. One short sentence works best.' },
      { id: 'display', label: 'Display name', limit: 20, hard: true, rows: 1, nameField: true, hint: 'Up to 20 characters.' } ] },
    pinterest: { name: 'Pinterest Ads', fields: [
      { id: 'title', label: 'Title', limit: 100, hard: true, seen: 40, rows: 2, hint: 'Up to 100 characters. Only the first 40 may show in feeds.' },
      { id: 'description', label: 'Description', limit: 800, hard: true, rows: 4, hint: 'Up to 800 characters. Not shown in feeds, but used for relevance.' } ] },
    snapchat: { name: 'Snapchat Ads', fields: [
      { id: 'brand', label: 'Brand name', limit: 32, hard: true, rows: 1, nameField: true, hint: 'Up to 32 characters.' },
      { id: 'headline', label: 'Headline', limit: 34, hard: true, rows: 1, hint: 'Up to 34 characters.' } ] }
  };

  var EXAMPLES = {
    google: { headlines: 'LINEN SHIRTS ON SALE\nLinen Shirts That Stay Cool All Summer\nBest Quality!!\nShips in 24 Hours', descriptions: 'Light linen shirts in 12 colours. Free returns within 30 days. Shop the summer range.' },
    meta: { primary: 'Are you overweight and tired of shirts that don’t fit? Discover our new collection and take your style to the next level with premium quality linen that keeps you cool all day long, every day.', headline: 'Discover our brand new summer collection' },
    tiktok: { caption: 'Linen that stays cool 😎 #summer #linen www.yourshop.com', display: 'Your Shop' },
    pinterest: { title: 'Our brand new collection is finally here: linen shirts for men', description: 'Light linen shirts in 12 colours, made for warm days.' },
    snapchat: { brand: 'Your Shop', headline: 'Linen shirts that stay cool all summer' }
  };

  var CTA = /\b(shop|buy|order|get|book|call|try|start|sign up|join|download|learn|see|find|request|reserve|claim|compare|browse|subscribe|contact|visit|apply|save|choose|pick|schedule|explore|discover|watch|add|grab|ask)\b/i;
  var VAGUE = ['best quality', 'high quality', 'premium quality', 'top quality', 'next level', 'one-stop shop', 'one stop shop', 'world-class', 'world class', 'cutting-edge', 'cutting edge', 'state-of-the-art', 'game-changer', 'game changer', 'game-changing', 'look no further', 'unlock your', 'unleash', 'elevate your', 'discover our', 'our new collection', 'something for everyone', 'and much more', 'tailored solutions', 'innovative solutions'];
  var CLAIM = /(\b(?:guaranteed|risk[- ]free|100% (?:free|safe|effective)|number one|world[’']s best|the best|the cheapest|lowest prices?)\b|#1(?!\d))/i;
  // Only attributes Meta's personal-attributes policy covers, stated about
  // "you". Colours and the like need to end the phrase ("are you black?"), so
  // "are you looking for black shoes" is left alone.
  var ATTRIBUTE = /\b(?:(?:are you|you are|you[’']re)(?: (?:a|an|very|too|feeling|currently|living with|struggling with|suffering from))?|do you (?:have|suffer from))\s+(?:overweight|obese|diabet\w+|depress(?:ed|ion)|anxi(?:ous|ety)|disabled|pregnant|christian|muslim|jewish|hindu|buddhist|gay|lesbian|bisexual|transgender|bankrupt|broke|in debt|debts?|adhd|cancer|(?:convicted )?felon|convicted|(?:over |under )?\d{2} years old|(?:over|under) \d{2}\b(?!%)|(?:black|asian|hispanic|latino|latina)(?=\s*(?:[?.,!]|$|and\b|or\b)))/i;
  // Meta's own examples of text it rejects: "Suffering from depression? Get help now." and "Meet other Buddhists".
  var ATTRIBUTE_2 = /(?:^|[.!?]\s+)(?:suffering from|struggling with)\s+(?:depression|anxiety|diabetes|cancer|debts?|obesity|adhd)\b[^.!?]*\?|\b(?:meet|date|find) other (?:black|asian|christian|muslim|jewish|hindu|buddhist|gay|lesbian|transgender|disabled|senior)s?\b/i;
  var ABBR = ['ASAP', 'HVAC', 'NASA', 'IKEA', 'FAQS', 'HTML', 'JPEG', 'CAMO', 'GDPR', 'USDA', 'SAAS', 'ROAS'];
  var EMOJI; try { EMOJI = new RegExp('\\p{Extended_Pictographic}|[\\u{1F1E6}-\\u{1F1FF}]{2}', 'gu'); } catch (_) { EMOJI = /[\uD83C-\uD83E][\uDC00-\uDFFF]/g; }
  var WIDE = /[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60\uFFE0-\uFFE6]/;
  var PHONE = /(?:\+\d{1,3}[\s.-]?|\b0)(?:\(?\d{1,4}\)?[\s.-]?){2,4}\d{2,4}\b|\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/;
  var STOP = ' the and for with you your our are from that this all not has have more per its into out who can will now new '.split(' ');

  // {KeyWord:Linen Shirts} counts as its default text, as it does in Google Ads.
  function plain(platform, s) { return platform === 'google' ? s.replace(/\{\s*keyword\s*:\s*([^}]*)\}/gi, '$1') : s; }
  function len(platform, s) {
    var n = 0;
    Array.from(plain(platform, s)).forEach(function (ch) { n += platform === 'google' && WIDE.test(ch) ? 2 : 1; });
    return n;
  }
  function cutAt(s, n) { return Array.from(s).slice(0, n).join('').trim(); }
  function quote(s) { return '“' + s + '”'; }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  // One text: a field, or one line of a list.
  function checkText(platform, f, text, label) {
    var out = [], t = plain(platform, text), n = len(platform, text), G = platform === 'google';
    function add(level, title, detail) { out.push({ level: level, where: label, title: title, detail: detail }); }

    if (f.limit && n > f.limit) {
      if (f.hard) add('fix', plural(n - f.limit, 'character') + ' too long', n + ' of ' + f.limit + ' characters. Longer text isn’t accepted.');
      else add('warn', 'May be cut off', n + ' characters; Meta recommends up to ' + f.limit + '. Make sure the start works alone: ' + quote(cutAt(t, f.limit) + '…'));
    }
    if (f.seen && n > f.seen) add('warn', 'Only the start may show in feeds', 'On some devices people see: ' + quote(cutAt(t, f.seen) + '…'));

    var caps = (t.match(/\b[A-Z]{4,}\b/g) || []).filter(function (w) { return ABBR.indexOf(w) < 0; });
    if (caps.length && !f.nameField) add(G ? 'fix' : 'tip', 'Words in capitals: ' + caps.slice(0, 3).join(', '), G ? 'Google doesn’t allow capitals for emphasis. Brand names, abbreviations and coupon codes can be fine.' : 'Capitals read like shouting. Keep them for brand names and codes.');
    if (/\b(?:[A-Za-z]\.){4,}/.test(t)) add(G ? 'fix' : 'tip', 'Letters split by dots', 'Write the word normally.');
    var punct = t.match(/[!?][!?]+|,{2,}|\.{4,}/);
    if (punct) add(G ? 'fix' : 'tip', 'Repeated punctuation: ' + punct[0], G ? 'Google doesn’t allow punctuation repeated for emphasis. Use one.' : 'One is enough. More makes an ad look less trustworthy.');
    var em = t.replace(/[©®™]/g, '').match(EMOJI) || [];
    if (em.length && G) add('fix', 'Emoji', 'Google Ads doesn’t accept emoji in ad text.');
    else if (em.length > 3) add('tip', plural(em.length, 'emoji'), 'One or two can help people scan. More gets in the way of the message.');
    if (G && /\*\w[^*]*\*|[•►★➤]/.test(t)) add('fix', 'Decorative symbols', 'Google doesn’t allow symbols used as decoration. A star rating such as 5* is fine.');
    if (G && PHONE.test(t)) add('fix', 'Looks like a phone number', 'Google doesn’t allow phone numbers in ad text. Use a call asset instead.');
    if (platform === 'tiktok' && f.id === 'caption') {
      var bad = [];
      if (/https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|net|org|io|co|shop|store)\b/i.test(t)) bad.push('links');
      if (/(^|\s)@\w/.test(t)) bad.push('@ mentions');
      if (/(^|\s)#\w/.test(t)) bad.push('hashtags');
      if (bad.length) add('fix', 'Contains ' + bad.join(' and '), 'TikTok doesn’t allow these in the caption of a non-Spark ad. The rule is different for Spark Ads, which use an existing post.');
      if (n > 100) add('warn', 'Long for TikTok', n + ' characters. TikTok shows at most 4 lines, so put the point first.');
    }
    if (platform === 'meta') {
      var at = t.match(ATTRIBUTE) || t.match(ATTRIBUTE_2);
      if (at) add('fix', 'Points at a personal attribute: ' + quote(at[0]), 'Meta doesn’t allow text that states or implies something personal about the reader, such as health, religion or finances. Describe the product instead.');
    }
    var ph = t.match(/\[[^\]]{2,30}\]|\{\{[^}]+\}\}|<[^>]{2,30}>|lorem ipsum|\bx{4,}\b/i);
    if (ph) add('fix', 'Unfinished text: ' + ph[0], 'This looks like a placeholder. Replace it before the ad goes live.');
    if (f.nameField) return out;

    var low = t.toLowerCase();
    var v = VAGUE.filter(function (p) { return low.indexOf(p) >= 0; });
    if (v.length) add('tip', 'Could be about anyone: ' + v.slice(0, 2).map(quote).join(', '), 'A competitor could say the same. Swap it for a fact: a number, a material, a delivery time.');
    var cl = t.match(CLAIM);
    if (cl) add('warn', 'A claim you need to prove: ' + quote(cl[0]), 'Make sure the landing page backs it up, or use a claim you can show.');
    var count = {};
    (low.match(/[a-zà-ÿ]{4,}/g) || []).forEach(function (w) { if (STOP.indexOf(w) < 0) count[w] = (count[w] || 0) + 1; });
    var rep = Object.keys(count).filter(function (w) { return count[w] >= (t.length > 200 ? 5 : 3); });
    if (rep.length) add(G ? 'fix' : 'tip', 'Repeats ' + quote(rep[0]) + ' ' + count[rep[0]] + ' times', G ? 'Google doesn’t allow unnecessary repetition.' : 'Use the space for something new.');
    return out;
  }

  function check(platform, values) {
    var P = PLATFORMS[platform], findings = [], counts = [], all = [], good = [];
    values = values || {};
    P.fields.forEach(function (f) {
      var raw = String(values[f.id] || '').trim();
      var items = f.list ? raw.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean) : (raw ? [raw] : []);
      items.forEach(function (t, i) {
        var label = f.list ? f.one + ' ' + (i + 1) : f.label;
        counts.push({ label: label, text: t, n: len(platform, t), limit: f.limit || null, hard: !!f.hard });
        findings = findings.concat(checkText(platform, f, t, label));
        if (!f.nameField) all.push(plain(platform, t));
      });
      if (!f.list || !items.length) return;
      if (items.length < f.min) findings.push({ level: 'fix', where: f.label, title: 'Add ' + plural(f.min - items.length, f.one.toLowerCase()), detail: 'A responsive search ad needs at least ' + f.min + '.' });
      if (items.length > f.max) findings.push({ level: 'fix', where: f.label, title: 'Too many ' + f.label.toLowerCase(), detail: 'You have ' + items.length + '; the maximum is ' + f.max + '.' });
      var seen = {}, dup = null;
      items.forEach(function (t) { var k = t.toLowerCase(); if (seen[k]) dup = t; seen[k] = 1; });
      if (dup) findings.push({ level: 'fix', where: f.label, title: 'Used twice: ' + quote(dup), detail: 'Google combines your lines, so each one should say something different.' });
    });
    if (platform === 'snapchat' && values.brand && values.headline && values.brand.trim().toLowerCase() === values.headline.trim().toLowerCase()) findings.push({ level: 'tip', where: 'Headline', title: 'Same as your brand name', detail: 'Snapchat shows both. Use the headline for the offer.' });
    var text = all.join(' \n ');
    if (text.length >= 20) {
      if (!CTA.test(text)) findings.push({ level: 'tip', where: 'Whole ad', title: 'No clear next step', detail: 'Tell people what to do: shop, book, compare, get a quote.' });
      else good.push('Tells people what to do next');
      if (!/\d/.test(text)) findings.push({ level: 'tip', where: 'Whole ad', title: 'No number in your copy', detail: 'A price, delivery time, size or quantity makes an ad easier to believe.' });
      else good.push('Has a concrete number');
    }
    if (counts.length && !findings.some(function (x) { return x.level === 'fix'; })) good.push('No limit or rule broken that we check');
    var order = ['fix', 'warn', 'tip'], sorted = [];
    order.forEach(function (l) { sorted = sorted.concat(findings.filter(function (x) { return x.level === l; })); });
    function num(l) { return findings.filter(function (x) { return x.level === l; }).length; }
    return { empty: !counts.length, counts: counts, findings: sorted, good: good, fix: num('fix'), warn: num('warn'), tip: num('tip') };
  }

  function summary(r) {
    if (r.empty) return 'Your result appears here';
    if (!r.findings.length) return 'Nothing to change';
    var p = [];
    if (r.fix) p.push(r.fix + ' to fix');
    if (r.warn) p.push(r.warn + ' to check');
    if (r.tip) p.push(plural(r.tip, 'tip'));
    return p.join(', ');
  }
  var LEVEL = { fix: 'Fix', warn: 'Check', tip: 'Tip' };
  function report(platform, r) {
    return [PLATFORMS[platform].name + ' copy check: ' + summary(r), '']
      .concat(r.counts.map(function (c) { return c.label + ' (' + c.n + (c.limit ? '/' + c.limit : '') + '): ' + c.text; }), [''],
        r.findings.map(function (x) { return '[' + LEVEL[x.level] + '] ' + x.where + ': ' + x.title + '. ' + x.detail; }),
        ['', 'Checked with joincamo.com/ad-copy-checker/']).join('\n');
  }

  function mount(doc) {
    var box = doc && doc.getElementById('ccTool'); if (!box) return;
    var fieldsEl = doc.getElementById('ccFields'), out = doc.getElementById('ccResult'), live = doc.getElementById('ccLive'), copyBtn = doc.getElementById('ccCopy');
    var current = 'google', store = {}, last = null, timer = 0;
    function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
    function values() { return store[current] || (store[current] = {}); }

    function render() {
      var r = last = check(current, values());
      out.textContent = '';
      out.appendChild(el('h2', 'cc-sum ' + (r.empty ? 'is-empty' : r.fix ? 'is-fix' : r.warn ? 'is-warn' : 'is-ok'), summary(r)));
      copyBtn.hidden = r.empty;
      if (r.empty) { out.appendChild(el('p', 'cc-empty', 'You’ll see what is too long, what breaks a platform rule and what could be stronger. No copy at hand? Try the example.')); return; }
      var c = el('ul', 'cc-counts');
      r.counts.forEach(function (x) {
        var over = x.limit && x.n > x.limit, li = el('li', 'cc-count' + (over ? (x.hard ? ' is-fix' : ' is-warn') : ''));
        li.appendChild(el('span', 'cc-count-l', x.label));
        li.appendChild(el('span', 'cc-count-n', x.limit ? x.n + ' / ' + x.limit : plural(x.n, 'character')));
        if (x.limit) { var bar = el('span', 'cc-bar'), i = el('i'); i.style.width = Math.min(100, x.n / x.limit * 100) + '%'; bar.setAttribute('aria-hidden', 'true'); bar.appendChild(i); li.appendChild(bar); }
        c.appendChild(li);
      });
      out.appendChild(c);
      if (r.findings.length) {
        var l = el('ul', 'cc-finds');
        r.findings.forEach(function (x) {
          var li = el('li', 'cc-find is-' + x.level), top = el('div', 'cc-find-top');
          top.appendChild(el('span', 'cc-pill', LEVEL[x.level])); top.appendChild(el('span', 'cc-where', x.where)); li.appendChild(top);
          li.appendChild(el('strong', '', x.title)); li.appendChild(el('p', '', x.detail)); l.appendChild(li);
        });
        out.appendChild(l);
      }
      if (r.good.length) { var g = el('ul', 'cc-good'); r.good.forEach(function (t) { g.appendChild(el('li', '', t)); }); out.appendChild(g); }
    }
    function changed() { render(); clearTimeout(timer); timer = setTimeout(function () { live.textContent = last.empty ? '' : summary(last); }, 900); }

    function fields() {
      fieldsEl.textContent = '';
      PLATFORMS[current].fields.forEach(function (f) {
        var w = el('div', 'cc-field'), lab = el('label', '', f.label), id = 'cc-' + current + '-' + f.id, inp;
        lab.htmlFor = id;
        if (f.rows === 1) { inp = el('input'); inp.type = 'text'; } else { inp = el('textarea'); inp.rows = f.rows; }
        inp.id = id; inp.maxLength = 3000; inp.value = values()[f.id] || ''; inp.setAttribute('autocomplete', 'off'); inp.setAttribute('aria-describedby', id + '-h');
        inp.addEventListener('input', function () { values()[f.id] = inp.value; changed(); });
        var hint = el('p', 'cc-hint', f.hint); hint.id = id + '-h';
        w.appendChild(lab); w.appendChild(inp); w.appendChild(hint); fieldsEl.appendChild(w);
      });
    }
    Array.prototype.forEach.call(box.querySelectorAll('input[name="ccPlatform"]'), function (b) {
      if (b.checked) current = b.value;
      b.addEventListener('change', function () { if (b.checked) { current = b.value; fields(); changed(); } });
    });
    doc.getElementById('ccExample').addEventListener('click', function () { store[current] = Object.assign({}, EXAMPLES[current]); fields(); changed(); });
    doc.getElementById('ccClear').addEventListener('click', function () { store[current] = {}; fields(); changed(); var f = fieldsEl.querySelector('textarea,input'); if (f) f.focus(); });
    copyBtn.addEventListener('click', function () {
      function done(t) { copyBtn.textContent = t; setTimeout(function () { copyBtn.textContent = 'Copy result'; }, 1800); }
      try { navigator.clipboard.writeText(report(current, last)).then(function () { done('Copied'); }, function () { done('Copy failed'); }); } catch (_) { done('Copy failed'); }
    });
    fields(); render();
  }

  return { PLATFORMS: PLATFORMS, EXAMPLES: EXAMPLES, check: check, len: len, summary: summary, report: report, mount: mount };
});
