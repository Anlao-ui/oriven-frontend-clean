/* ════════════════════════════════════════════════════════════════
   CAMO cookie & tracking consent (marketing site, app, /learn pages)

   Categories:
     essential   — always on: sign-in session, this choice itself.
     statistics  — CAMO's own cookieless page statistics and the
                   first-touch source of a signup (js/site-analytics.js).
                   No cookies, no IP stored, no third party; on by default
                   (low-impact first-party analytics), can be switched off
                   here. Do Not Track / Global Privacy Control switch it off.
     analytics   — HeyCatch visitor analytics on the public website (the
                   module script in each page's <head>). OFF until the
                   visitor opts in: HeyCatch keeps a visitor id in
                   localStorage and a cookie, so it needs consent. The SDK
                   starts gated (optOutCapturingByDefault: no capture, no
                   storage) and is released by optInCapturing() only here.
                   Do Not Track / Global Privacy Control keep it off.
                   The same opt-in loads Google Tag Manager (GTM-TG8CFRMZ,
                   the official gtm.js loader, once) on the public website,
                   for Google Analytics 4 configured inside that container.
                   Not before consent (the cookie policy promises that), not
                   in the app (/app), and no <noscript> iframe: without
                   JavaScript no consent can be given. Consent Mode
                   analytics_storage follows this choice.
     advertising — Google Ads (gtag.js, AW-18538836764). OFF until the
                   visitor explicitly accepts. Until then gtag.js is not
                   even loaded; Google Consent Mode v2 defaults are all
                   "denied" so nothing can be stored or sent before consent.
                   The same opt-in loads the Google tag of the second Google
                   Ads account (GTM-MVD5Z8C3, destination AW-18648313259) on
                   the public website, not in the app (/app).
                   The same opt-in loads the Meta Pixel (1485858936461944,
                   Meta's fbevents.js) with a PageView on the public website;
                   in the app it only loads to send CompleteRegistration
                   after an account was created. Withdrawing consent revokes
                   it and removes the _fbp/_fbc cookies.

   The choice is kept in localStorage ("orv_consent_v1": strictly necessary
   to remember it) and can be changed any time via orvConsent.open() — the
   "Cookie settings" links in the footers.
   ════════════════════════════════════════════════════════════════ */
(function () {
  if (window.orvConsent) return;
  var KEY = 'orv_consent_v1';
  var AW_ID = 'AW-18538836764'; // Google Ads account "OrivenAI" — the only one tracked here
  var GTM_ID = 'GTM-TG8CFRMZ'; // Google Tag Manager container (GA4 lives in there)
  var ADS_GTM_ID = 'GTM-MVD5Z8C3'; // Google tag of the second Google Ads account (AW-18648313259)
  var META_PIXEL_ID = '1485858936461944'; // Meta Pixel (Events Manager, portfolio Camo)
  var VERSION = 1;
  var privacySignal = (navigator.globalPrivacyControl === true) || (navigator.doNotTrack === '1') || (window.doNotTrack === '1');

  // Google Consent Mode v2 — denied by default, before anything else.
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied',
    functionality_storage: 'granted', security_storage: 'granted', wait_for_update: 500,
  });

  function read() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v && v.v === VERSION ? v : null; } catch (_) { return null; }
  }
  function write(c) {
    var v = { v: VERSION, ads: !!c.ads, stats: !!c.stats, hc: !!c.hc, at: new Date().toISOString() };
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (_) {}
    return v;
  }
  var state = read();

  // Google Tag Assistant / tag debug sessions open the site with ?gtm_debug=…
  // (remembered for the tab, since links drop the parameter). The tag still
  // loads only after "Accept advertising" — the cookie policy says "The Google
  // Ads tag isn't loaded until you accept", so Advanced Consent Mode (loading
  // gtag.js before a choice) is deliberately not used. Instead, a debug session
  // without advertising consent asks once, even if "reject" was stored earlier,
  // rather than showing nothing; nothing is granted without the click.
  var DEBUG_KEY = 'orv_tag_debug', ASKED_KEY = 'orv_tag_debug_asked';
  var debugSession = /[?&]gtm_debug=/.test(location.search);
  try { if (debugSession) sessionStorage.setItem(DEBUG_KEY, '1'); else debugSession = sessionStorage.getItem(DEBUG_KEY) === '1'; } catch (_) {}
  function debugAsked() { try { return sessionStorage.getItem(ASKED_KEY) === '1'; } catch (_) { return false; } }
  function markDebugAsked() { try { sessionStorage.setItem(ASKED_KEY, '1'); } catch (_) {} }

  // The app (/app) loads the tag only to send the Signup conversion below.
  // Google's tag configuration also counts every page view under /app as an
  // "Aanmelding" conversion (a URL rule on the same label), so loading it on
  // every app visit would count log-ins, reloads and returning visits as signups.
  var tagOnDemand = /^\/app(\.html)?$/.test(location.pathname);
  var adsLoaded = false;
  function tagPresent(id) { return !!document.querySelector('script[src*="googletagmanager.com/gtm.js?id=' + id + '"]'); }
  function loadAds() {
    if (adsLoaded) return;
    adsLoaded = true;
    window.gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' });
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + AW_ID;
    document.head.appendChild(s);
    window.gtag('js', new Date());
    window.gtag('config', AW_ID);
    loadMeta();
    // Second Google Ads account: Google's snippet (gtm.js + the gtag('js')
    // call above, on the shared dataLayer). Not in the app, where the tag is
    // only loaded to send the Signup conversion.
    if (!tagOnDemand && !tagPresent(ADS_GTM_ID)) {
      var g = document.createElement('script');
      g.async = true; g.src = 'https://www.googletagmanager.com/gtm.js?id=' + ADS_GTM_ID;
      document.head.appendChild(g);
    }
  }
  // Meta Pixel: Meta's official base code, run only after advertising consent.
  var metaLoaded = false;
  function loadMeta() {
    // Not inside frames (the /demo-app preview on the homepage): one PageView per visit.
    var framed = false; try { framed = window.self !== window.top; } catch (_) { framed = true; }
    if (metaLoaded || framed) return;
    metaLoaded = true;
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('consent', 'grant');
    window.fbq('init', META_PIXEL_ID);
    if (!tagOnDemand) window.fbq('track', 'PageView');
  }
  function applyAds(granted) {
    if (granted) { if (!tagOnDemand) loadAds(); return; }
    window.gtag('consent', 'update', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    if (typeof window.fbq === 'function') window.fbq('consent', 'revoke');
    // Withdrawn after loading: Google cookies set earlier are removed.
    if (adsLoaded || tagOnDemand) document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (/^(_gcl_|_gac_|_ga|IDE|test_cookie|_fbp|_fbc)/.test(n)) {
        var host = location.hostname.replace(/^www\./, '');
        ['', '; domain=' + host, '; domain=.' + host].forEach(function (d) { document.cookie = n + '=; Max-Age=0; path=/' + d; });
      }
    });
  }

  // ── Google Tag Manager (visitor analytics consent) ───────────────
  // The official GTM snippet, run once after the opt-in: same dataLayer as
  // gtag (Google's supported setup), gtm.start + gtm.js event, async gtm.js.
  // Never on the app: the Google Ads tag config counts every /app page view
  // as a signup, so nothing Google-tag-like loads there except the Signup
  // conversion above.
  var gtmScope = !/^\/app(\.html|\/.*)?$/.test(location.pathname);
  var gtmLoaded = false;
  function loadGtm() {
    if (gtmLoaded || !gtmScope) return;
    gtmLoaded = true;
    if (tagPresent(GTM_ID)) return; // already on the page
    (function (w, d, s, l, i) {
      w[l] = w[l] || []; w[l].push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      var f = d.getElementsByTagName(s)[0], j = d.createElement(s), dl = l != 'dataLayer' ? '&l=' + l : '';
      j.async = true; j.src = 'https://www.googletagmanager.com/gtm.js?id=' + i + dl;
      if (f && f.parentNode) f.parentNode.insertBefore(j, f); else d.head.appendChild(j);
    })(window, document, 'script', 'dataLayer', GTM_ID);
  }
  var analyticsGranted = false; // Consent Mode default above: denied
  function applyAnalytics(granted) {
    granted = !!granted;
    if (granted === analyticsGranted) { if (granted) loadGtm(); return; } // only changes are sent
    analyticsGranted = granted;
    if (granted) {
      window.gtag('consent', 'update', { analytics_storage: 'granted' });
      loadGtm();
      return;
    }
    window.gtag('consent', 'update', { analytics_storage: 'denied' });
    // Withdrawn: Google Analytics cookies set earlier are removed.
    if (gtmLoaded) document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (/^_ga(_|$)/.test(n)) {
        var host = location.hostname.replace(/^www\./, '');
        ['', '; domain=' + host, '; domain=.' + host].forEach(function (d) { document.cookie = n + '=; Max-Age=0; path=/' + d; });
      }
    });
  }

  function statsAllowed() {
    if (privacySignal) return false;
    return state ? state.stats !== false : true;
  }
  function adsAllowed() { return !!(state && state.ads); }
  // HeyCatch visitor analytics: only after an explicit opt-in (missing = no).
  function analyticsAllowed() { return !privacySignal && !!(state && state.hc); }

  function emit() { try { document.dispatchEvent(new CustomEvent('orv:consent', { detail: { ads: adsAllowed(), stats: statsAllowed(), analytics: analyticsAllowed() } })); } catch (_) {} }

  // ── UI ────────────────────────────────────────────────────────────
  var CSS = '' +
    '.orv-cc{position:fixed;z-index:99990;left:16px;right:16px;bottom:16px;max-width:560px;margin-left:auto;background:#F2F2FA;color:#171725;border:1px solid rgba(23, 23, 37, .14);border-radius:18px;padding:20px;box-shadow:0 20px 60px -20px rgba(252, 251, 254, .7);font:14.5px/1.55 Geist,system-ui,-apple-system,"Segoe UI",sans-serif}' +
    '.orv-cc h2{font-size:16px;font-weight:700;margin:0 0 6px}.orv-cc p{margin:0 0 14px;color:rgba(23, 23, 37, .75)}.orv-cc a{color:#7041C8}' +
    '.orv-cc-row{display:flex;flex-wrap:wrap;gap:10px}.orv-cc-row button{flex:1 1 140px;min-height:44px;border-radius:999px;font:600 14px Geist,system-ui,sans-serif;cursor:pointer;padding:0 18px;border:1px solid rgba(23, 23, 37, .2);background:#F2F2FA;color:#171725}' +
    '.orv-cc-row button.orv-cc-strong{background:#171725;color:#FCFBFE;border-color:#171725}.orv-cc-row button.orv-cc-link{flex:0 0 auto;background:none;border:0;color:rgba(23, 23, 37, .75);text-decoration:underline;padding:0 6px}' +
    '.orv-cc button:focus-visible,.orv-cc input:focus-visible{outline:2px solid #7041C8;outline-offset:2px}' +
    '.orv-cc-cat{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-top:1px solid rgba(23, 23, 37, .08)}.orv-cc-cat:last-of-type{margin-bottom:14px}' +
    '.orv-cc-cat input{width:20px;height:20px;margin-top:2px;accent-color:#7041C8;flex:0 0 auto}.orv-cc-cat strong{display:block;font-size:14.5px}.orv-cc-cat span{display:block;color:rgba(23, 23, 37, .65);font-size:13.5px}' +
    '@media (max-width:480px){.orv-cc{left:8px;right:8px;bottom:8px;padding:16px}}';
  var root = null;
  // Words in the app's language (window.CURRENT_LANG, js/settings.js);
  // the public site has no language setting and stays English.
  var TXT = {
    en: { title: 'Your privacy choices', body: 'CAMO uses essential storage to run the site and its own cookieless statistics to see which pages help people. With your permission, we also use HeyCatch and Google Analytics to understand how visitors use our website, and Google Ads and Meta cookies to measure our advertising.', policy: 'Cookie policy', reject: 'Reject all', accept: 'Accept all', settings: 'Settings', sTitle: 'Cookie settings', ess: 'Essential', essD: 'Sign-in and this choice. Always on.', stats: 'Statistics', statsD: 'CAMO’s own page statistics and where a signup came from. No cookies, no IP address stored.', gpc: 'Off because your browser sends a privacy signal.', ads: 'Advertising', adsD: 'Google Ads and Meta cookies to measure our ads. Off unless you turn it on.', hc: 'Visitor analytics', hcD: 'HeyCatch and Google Analytics (loaded through Google Tag Manager): how visitors use our website (pages, clicks, device, country). They keep a visitor ID in cookies and browser storage: up to a year for HeyCatch, up to two years for Google Analytics. Off unless you turn it on.', save: 'Save choices' },
    nl: { title: 'Jouw privacykeuzes', body: 'CAMO gebruikt noodzakelijke opslag om de site te laten werken en eigen statistieken zonder cookies om te zien welke pagina’s mensen helpen. Met jouw toestemming gebruiken we ook HeyCatch en Google Analytics om te begrijpen hoe bezoekers onze website gebruiken, en Google Ads- en Meta-cookies om onze advertenties te meten.', policy: 'Cookiebeleid', reject: 'Alles weigeren', accept: 'Alles accepteren', settings: 'Instellingen', sTitle: 'Cookie-instellingen', ess: 'Noodzakelijk', essD: 'Inloggen en deze keuze. Altijd aan.', stats: 'Statistieken', statsD: 'De eigen paginastatistieken van CAMO en waar een aanmelding vandaan kwam. Geen cookies, geen IP-adres opgeslagen.', gpc: 'Uit omdat je browser een privacysignaal stuurt.', ads: 'Advertenties', adsD: 'Google Ads- en Meta-cookies om onze advertenties te meten. Uit, tenzij je ze aanzet.', hc: 'Bezoekersanalyse', hcD: 'HeyCatch en Google Analytics (geladen via Google Tag Manager): hoe bezoekers onze website gebruiken (pagina’s, klikken, apparaat, land). Ze bewaren een bezoekers-ID in cookies en browseropslag: maximaal een jaar bij HeyCatch, maximaal twee jaar bij Google Analytics. Uit, tenzij je het aanzet.', save: 'Keuzes opslaan' },
    de: { title: 'Deine Datenschutzeinstellungen', body: 'CAMO nutzt notwendige Speicherung für den Betrieb der Website und eigene Statistiken ohne Cookies, um zu sehen, welche Seiten helfen. Mit deiner Erlaubnis verwenden wir außerdem HeyCatch und Google Analytics, um zu verstehen, wie Besucher unsere Website nutzen, und Google-Ads- und Meta-Cookies, um unsere Werbung zu messen.', policy: 'Cookie-Richtlinie', reject: 'Alle ablehnen', accept: 'Alle akzeptieren', settings: 'Einstellungen', sTitle: 'Cookie-Einstellungen', ess: 'Notwendig', essD: 'Anmeldung und diese Auswahl. Immer an.', stats: 'Statistik', statsD: 'Die eigenen Seitenstatistiken von CAMO und woher eine Registrierung kam. Keine Cookies, keine IP-Adresse gespeichert.', gpc: 'Aus, weil dein Browser ein Datenschutzsignal sendet.', ads: 'Werbung', adsD: 'Google-Ads- und Meta-Cookies, um unsere Anzeigen zu messen. Aus, bis du sie einschaltest.', hc: 'Besucheranalyse', hcD: 'HeyCatch und Google Analytics (über Google Tag Manager geladen): wie Besucher unsere Website nutzen (Seiten, Klicks, Gerät, Land). Sie speichern eine Besucher-ID in Cookies und im Browser: bis zu einem Jahr bei HeyCatch, bis zu zwei Jahren bei Google Analytics. Aus, bis du sie einschaltest.', save: 'Auswahl speichern' },
    fr: { title: 'Vos choix de confidentialité', body: 'CAMO utilise un stockage essentiel au fonctionnement du site et ses propres statistiques sans cookies pour voir quelles pages aident les visiteurs. Avec votre accord, nous utilisons aussi HeyCatch et Google Analytics pour comprendre comment les visiteurs utilisent notre site, et des cookies Google Ads et Meta pour mesurer nos publicités.', policy: 'Politique relative aux cookies', reject: 'Tout refuser', accept: 'Tout accepter', settings: 'Paramètres', sTitle: 'Paramètres des cookies', ess: 'Essentiels', essD: 'Connexion et ce choix. Toujours activés.', stats: 'Statistiques', statsD: 'Les statistiques de pages d’CAMO et l’origine d’une inscription. Pas de cookies, aucune adresse IP enregistrée.', gpc: 'Désactivées car votre navigateur envoie un signal de confidentialité.', ads: 'Publicité', adsD: 'Cookies Google Ads et Meta pour mesurer nos annonces. Désactivés sauf si vous les activez.', hc: 'Analyse des visites', hcD: 'HeyCatch et Google Analytics (chargé via Google Tag Manager) : comment les visiteurs utilisent notre site (pages, clics, appareil, pays). Ils conservent un identifiant de visiteur dans des cookies et le stockage du navigateur : jusqu’à un an pour HeyCatch, jusqu’à deux ans pour Google Analytics. Désactivée sauf si vous l’activez.', save: 'Enregistrer mes choix' },
    es: { title: 'Tus opciones de privacidad', body: 'CAMO usa almacenamiento esencial para que el sitio funcione y sus propias estadísticas sin cookies para ver qué páginas ayudan. Con tu permiso, también usamos HeyCatch y Google Analytics para entender cómo los visitantes usan nuestro sitio, y cookies de Google Ads y Meta para medir nuestra publicidad.', policy: 'Política de cookies', reject: 'Rechazar todo', accept: 'Aceptar todo', settings: 'Ajustes', sTitle: 'Ajustes de cookies', ess: 'Esenciales', essD: 'Inicio de sesión y esta elección. Siempre activas.', stats: 'Estadísticas', statsD: 'Las estadísticas de páginas propias de CAMO y de dónde vino un registro. Sin cookies, sin guardar la dirección IP.', gpc: 'Desactivadas porque tu navegador envía una señal de privacidad.', ads: 'Publicidad', adsD: 'Cookies de Google Ads y Meta para medir nuestros anuncios. Desactivadas salvo que las actives.', hc: 'Análisis de visitas', hcD: 'HeyCatch y Google Analytics (cargado mediante Google Tag Manager): cómo los visitantes usan nuestro sitio (páginas, clics, dispositivo, país). Guardan un ID de visitante en cookies y en el navegador: hasta un año en HeyCatch, hasta dos años en Google Analytics. Desactivado salvo que lo actives.', save: 'Guardar opciones' },
    pt: { title: 'As suas escolhas de privacidade', body: 'A CAMO usa armazenamento essencial para o site funcionar e estatísticas próprias sem cookies para ver que páginas ajudam as pessoas. Com a sua autorização, usamos também o HeyCatch e o Google Analytics para perceber como os visitantes usam o nosso site, e cookies do Google Ads e da Meta para medir a nossa publicidade.', policy: 'Política de cookies', reject: 'Recusar tudo', accept: 'Aceitar tudo', settings: 'Definições', sTitle: 'Definições de cookies', ess: 'Essenciais', essD: 'Sessão e esta escolha. Sempre ativos.', stats: 'Estatísticas', statsD: 'As estatísticas de páginas da própria CAMO e a origem de um registo. Sem cookies, sem endereço IP guardado.', gpc: 'Desligadas porque o seu navegador envia um sinal de privacidade.', ads: 'Publicidade', adsD: 'Cookies do Google Ads e da Meta para medir os nossos anúncios. Desligados, a menos que os ative.', hc: 'Análise de visitas', hcD: 'HeyCatch e Google Analytics (carregado através do Google Tag Manager): como os visitantes usam o nosso site (páginas, cliques, dispositivo, país). Guardam um ID de visitante em cookies e no armazenamento do navegador: até um ano no HeyCatch, até dois anos no Google Analytics. Desligada, a menos que a ative.', save: 'Guardar escolhas' }
  };
  function L() { var l = window.CURRENT_LANG; return TXT[l] || TXT.en; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ensureStyle() {
    if (document.getElementById('orvCcStyle')) return;
    var st = document.createElement('style'); st.id = 'orvCcStyle'; st.textContent = CSS; document.head.appendChild(st);
  }
  function close() { if (root && root.parentNode) root.parentNode.removeChild(root); root = null; }
  function save(c) {
    state = write(c);
    applyAds(state.ads);
    applyAnalytics(analyticsAllowed());
    close();
    emit();
  }
  function banner(settings) {
    ensureStyle(); close();
    root = document.createElement('div');
    root.className = 'orv-cc'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'false'); root.setAttribute('aria-labelledby', 'orvCcTitle');
    var statsOn = statsAllowed(), adsOn = adsAllowed(), hcOn = analyticsAllowed(), t = L();
    root.setAttribute('data-cc-view', settings ? 'settings' : 'banner');
    if (!settings) {
      root.innerHTML = '<h2 id="orvCcTitle">' + esc(t.title) + '</h2>' +
        '<p>' + esc(t.body) + ' <a href="/cookie-policy">' + esc(t.policy) + '</a></p>' +
        '<div class="orv-cc-row"><button type="button" data-cc-act="reject">' + esc(t.reject) + '</button><button type="button" data-cc-act="accept">' + esc(t.accept) + '</button><button type="button" class="orv-cc-link" data-cc-act="settings">' + esc(t.settings) + '</button></div>';
    } else {
      root.innerHTML = '<h2 id="orvCcTitle">' + esc(t.sTitle) + '</h2>' +
        '<div class="orv-cc-cat"><input type="checkbox" checked disabled id="orvCcEss"><label for="orvCcEss"><strong>' + esc(t.ess) + '</strong><span>' + esc(t.essD) + '</span></label></div>' +
        '<div class="orv-cc-cat"><input type="checkbox" id="orvCcStats"' + (statsOn ? ' checked' : '') + (privacySignal ? ' disabled' : '') + '><label for="orvCcStats"><strong>' + esc(t.stats) + '</strong><span>' + esc(t.statsD + (privacySignal ? ' ' + t.gpc : '')) + '</span></label></div>' +
        '<div class="orv-cc-cat"><input type="checkbox" id="orvCcHc"' + (hcOn ? ' checked' : '') + (privacySignal ? ' disabled' : '') + '><label for="orvCcHc"><strong>' + esc(t.hc) + '</strong><span>' + esc(t.hcD + (privacySignal ? ' ' + t.gpc : '')) + '</span></label></div>' +
        '<div class="orv-cc-cat"><input type="checkbox" id="orvCcAds"' + (adsOn ? ' checked' : '') + '><label for="orvCcAds"><strong>' + esc(t.ads) + '</strong><span>' + esc(t.adsD) + '</span></label></div>' +
        '<div class="orv-cc-row"><button type="button" data-cc-act="reject">' + esc(t.reject) + '</button><button type="button" class="orv-cc-strong" data-cc-act="save">' + esc(t.save) + '</button><button type="button" data-cc-act="accept">' + esc(t.accept) + '</button></div>';
    }
    root.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button[data-cc-act]'); if (!b) return;
      var a = b.getAttribute('data-cc-act');
      var statsBox = root.querySelector('#orvCcStats');
      var stats = statsBox ? statsBox.checked : statsAllowed();
      if (a === 'accept') save({ ads: true, stats: stats, hc: !privacySignal });
      else if (a === 'reject') save({ ads: false, stats: stats, hc: false });
      else if (a === 'save') save({ ads: !!root.querySelector('#orvCcAds').checked, stats: stats, hc: !!root.querySelector('#orvCcHc').checked && !privacySignal });
      else if (a === 'settings') banner(true);
    });
    root.addEventListener('keydown', function (e) { if (e.key === 'Escape' && state) close(); });
    (document.body || document.documentElement).appendChild(root);
    var first = root.querySelector('button, input:not([disabled])'); if (first && settings) first.focus();
    // An open banner follows a language change in the app.
    if (typeof window.applyLanguage === 'function' && !window.applyLanguage._cc) {
      var orig = window.applyLanguage;
      window.applyLanguage = function () { var r = orig.apply(this, arguments); try { if (root) banner(root.getAttribute('data-cc-view') === 'settings'); } catch (_) {} return r; };
      window.applyLanguage._cc = true;
    }
  }

  // ── Google Ads "Signup" conversion ───────────────────────────────
  // Sent only (1) after /api/signup has created the account (the callers pass
  // the new account id — never on page load or form submit), (2) when the
  // visitor has granted advertising consent (otherwise nothing is sent or
  // queued), and (3) once per account: a localStorage marker plus Google's own
  // de-duplication via transaction_id. Resolves when Google confirms or after
  // a short timeout, so a redirect right after signup doesn't cut the hit off.
  // Label of the "Aanmelding" action in AW-18538836764 (Google's tag config
  // lists it under that account). Explicit send_to: never sent to another account.
  var SIGNUP_SEND_TO = AW_ID + '/gI2OCMrExasdEJzmgIhF';
  var signupInFlight = {};
  function trackSignupConversion(userId) {
    return new Promise(function (resolve) {
      var id = String(userId || '');
      if (!/^[0-9a-f-]{36}$/i.test(id) || !adsAllowed()) return resolve(false);
      var key = 'orv_signup_conv_' + id;
      try { if (localStorage.getItem(key)) return resolve(false); } catch (_) {}
      if (signupInFlight[id]) return resolve(false);
      signupInFlight[id] = true;
      try { localStorage.setItem(key, new Date().toISOString()); } catch (_) {}
      loadAds(); // already loaded once consent was given; never loads twice
      var done = false; var finish = function () { if (!done) { done = true; resolve(true); } };
      window.gtag('event', 'conversion', { send_to: SIGNUP_SEND_TO, transaction_id: 'signup-' + id, event_callback: finish });
      try { window.fbq('track', 'CompleteRegistration', {}, { eventID: 'signup-' + id }); } catch (_) {}
      // Server copy for Meta's Conversions API (same eventID, so counted once).
      try {
        var ck = function (n) { var m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : undefined; };
        var api = (typeof API_BASE_URL !== 'undefined' ? API_BASE_URL : 'https://oriven-backand-clean.onrender.com') + '/api/meta/signup-event';
        fetch(api, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, keepalive: true, body: JSON.stringify({ userId: id, fbp: ck('_fbp'), fbc: ck('_fbc'), url: location.href.split('#')[0] }) }).catch(function () {});
      } catch (_) {}
      setTimeout(finish, 1500);
    });
  }

  window.orvConsent = {
    trackSignupConversion: trackSignupConversion,
    get: function () { return { decided: !!state, ads: adsAllowed(), stats: statsAllowed(), analytics: analyticsAllowed(), privacySignal: privacySignal, debugSession: debugSession, tagLoaded: adsLoaded, gtmLoaded: gtmLoaded }; },
    statsAllowed: statsAllowed, adsAllowed: adsAllowed, analyticsAllowed: analyticsAllowed,
    open: function () { banner(true); },
    set: function (c) { save({ ads: !!c.ads, stats: c.stats !== false, hc: !!c.analytics }); },
  };

  // Footer/legal links: <a data-cookie-settings> or href="#cookie-settings".
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-cookie-settings],a[href="#cookie-settings"]');
    if (!a) return; e.preventDefault(); banner(true);
  });

  if (state && state.ads && !tagOnDemand) loadAds();
  if (analyticsAllowed()) applyAnalytics(true);
  function start() {
    if (debugSession) {
      try { console.info('[CAMO consent] Google tag ' + AW_ID + (adsLoaded ? ' loaded (advertising consent granted).' : tagOnDemand && adsAllowed() ? ' loads in the app only to send the Signup conversion.' : ' waits for advertising consent — choose "Accept advertising" to load it.')); } catch (_) {}
      if (state && !adsAllowed() && !debugAsked()) { markDebugAsked(); banner(false); return; }
    }
    if (!state) banner(false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
