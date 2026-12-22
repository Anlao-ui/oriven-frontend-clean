// ════════════════════════════════════════════════════════════════
// SEO / AEO / GEO checks for the public site (no network, no browser).
//   node tests/seo.test.js
// Covers: generated static pages (tools/seo/build.js), the seo-meta edge
// function, index.html head + structured data, sitemap.xml, robots.txt,
// internal links, and that product facts on public pages match plans.js.
// ════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const ORIGIN = 'https://joincamo.com';
let pass = 0, fail = 0;
const check = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? 'PASS — ' : 'FAIL — ') + name + (ok || info === undefined ? '' : ' :: ' + JSON.stringify(info).slice(0, 400))); };
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const all = (re, s) => { const out = []; let m; const r = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'); while ((m = r.exec(s))) out.push(m); return out; };
const jsonLd = (html) => all(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/, html).map((m) => JSON.parse(m[1].trim()));
const text = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();

(async () => {
  console.log('\nA. Generated static pages');
  let fresh = true;
  try { execFileSync(process.execPath, [path.join(ROOT, 'tools/seo/build.js'), '--check'], { stdio: 'pipe' }); } catch (_) { fresh = false; }
  check('generated pages, sitemap block and edge function are up to date (build --check)', fresh);
  const { loadPages, outFile } = require(path.join(ROOT, 'tools/seo/build.js'));
  const pages = loadPages();
  check('43 pages: learn hub, 25 Learn articles (Madgicx and Smartly.io comparisons added 2026-11; Revealbot, AdEspresso, Creatopy, Optmyzr and Predis.ai 2026-12; three client-work guides 2026-12-17), 3 blog posts, 9 commercial pages (AI ad generator, AI video ad maker, AI ad copy generator and no-subscription added 2026-12; Free Ad Check 2026-12-11; agencies 2026-12-17; Ad Copy Checker 2026-12-18), 5 solution pages', pages.length === 43 && pages.filter((p) => /^\/solutions\/[a-z-]+$/.test(p.path) && p.kind === 'commercial').length === 5 && pages.filter((p) => p.kind === 'article' && p.path.startsWith('/learn/')).length === 25 && pages.filter((p) => p.path.startsWith('/blog/')).length === 3, pages.map((p) => p.path));
  const titles = new Set(), descs = new Set();
  for (const p of pages) {
    const html = read(outFile(p));
    const tab = (html.match(/<title>([^<]*)<\/title>/) || [])[1];
    // SEO (2026-12-10): <title> is the descriptive page title again and matches og:title
    const t = (html.match(/<meta property="og:title" content="([^"]*)"/) || [])[1];
    const d = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1];
    const canon = all(/<link rel="canonical" href="([^"]*)"/, html).map((m) => m[1]);
    const h1s = all(/<h1[\s>]/, html).length;
    const ld = jsonLd(html);
    const types = ld.map((x) => x['@type']);
    titles.add(t); descs.add(d);
    const ok = tab === t && t && t !== 'CAMO' && d && t.length <= 90 && d.length >= 90 && d.length <= 200 && canon.length === 1 && canon[0] === ORIGIN + p.path && h1s === 1
      && /<meta name="robots" content="index, follow">/.test(html) && html.includes(`<meta property="og:url" content="${ORIGIN + p.path}">`)
      && html.includes('og:image" content="https://joincamo.com/assets/og/camo-og.png"') && html.includes('twitter:card" content="summary_large_image"');
    check(`${p.path}: title, description, one self-canonical, one h1, robots, OG/Twitter`, ok, { t, tl: t && t.length, dl: d && d.length, canon, h1s });
    const need = ['Organization', 'BreadcrumbList'].concat(p.kind === 'article' ? ['Article'] : p.kind === 'hub' ? ['CollectionPage'] : ['WebPage', 'SoftwareApplication']);
    check(`${p.path}: JSON-LD valid and fits the page (${need.join(', ')})`, need.every((n) => types.includes(n)) && !types.includes('Review') && !types.includes('AggregateRating'), types);
    if (p.kind === 'article') {
      const a = ld.find((x) => x['@type'] === 'Article');
      check(`${p.path}: Article has a real publication date shown on the page`, /^\d{4}-\d{2}-\d{2}$/.test(a.datePublished) && html.includes(`<time datetime="${a.datePublished}">`));
    }
    const faqLd = ld.find((x) => x['@type'] === 'FAQPage');
    if (p.faq && p.faq.length) {
      const visible = all(/<details><summary>([\s\S]*?)<\/summary><div class="sp-faq-a">([\s\S]*?)<\/div><\/details>/, html).map((m) => [text(m[1]), text(m[2])]);
      const same = faqLd && faqLd.mainEntity.length === visible.length && faqLd.mainEntity.every((q, i) => q.name === visible[i][0] && q.acceptedAnswer.text === visible[i][1]);
      check(`${p.path}: FAQPage matches the visible Q&A exactly`, !!same, { ld: faqLd && faqLd.mainEntity.length, visible: visible.length });
    } else check(`${p.path}: no FAQPage without visible Q&A`, !faqLd);
    const bc = ld.find((x) => x['@type'] === 'BreadcrumbList');
    check(`${p.path}: breadcrumb ends at this page`, bc.itemListElement[bc.itemListElement.length - 1].item === ORIGIN + p.path && bc.itemListElement[0].item === ORIGIN + '/');
    check(`${p.path}: signup CTA present (/signup)`, all(/href="\/signup"/, html).length >= 2);
    check(`${p.path}: no fabricated trust signals`, !/(\d[\d,.]*\s*\+?\s*(customers|users|businesses|reviews))|btestimonials?b|★|bratings?b/i.test(text(html)), (text(html).match(/(\d[\d,.]*\s*\+?\s*(customers|users|businesses|reviews))|btestimonials?b|★|bratings?b/i) || [])[0]);
    check(`${p.path}: images have alt attributes`, all(/<img(?![^>]*\balt=)[^>]*>/, html).length === 0);
  }
  check('tab title CAMO everywhere; preview titles (og:title) unique', titles.size === pages.length);
  const genOut = pages.map((p) => { const t = text((read(outFile(p)).match(/<meta property="og:title" content="([^"]*)"/) || [])[1] || ''); return [p.path, [...t].length, t]; }).filter((x) => x[1] < 30 || x[1] > 60);
  check('every generated page has a 30–60 character preview title (og:title, c_title)', genOut.length === 0, genOut);
  check('descriptions unique', descs.size === pages.length);

  console.log('\nB. Internal links resolve');
  const idx = read('index.html');
  const viewMap = vm.runInNewContext('(' + idx.slice(idx.indexOf('var VIEW_MAP = {') + 'var VIEW_MAP = '.length, idx.indexOf('};', idx.indexOf('var VIEW_MAP = {')) + 1) + ')');
  const pageSeo = vm.runInNewContext('(' + idx.slice(idx.indexOf('var PAGE_SEO = {') + 'var PAGE_SEO = '.length, idx.indexOf('\n  };', idx.indexOf('var PAGE_SEO = {')) + 4) + ')');
  const spa = new Set(Object.keys(viewMap).concat(Object.values(pageSeo).map((s) => s.path).filter(Boolean)));
  const gen = new Set(pages.map((p) => p.path));
  const resolves = (href) => {
    if (/^mailto:|^https?:\/\//.test(href) || href.startsWith('#')) return true;
    const u = href.split('#')[0].split('?')[0];
    if (gen.has(u) || spa.has(u)) return true;
    // Netlify rewrites (200) are real routes too, e.g. /demo → /app.html
    if (fs.readFileSync(path.join(ROOT, '_redirects'), 'utf8').split(/\r?\n/).some((l) => { const x = l.trim().split(/\s+/); return x[0] === u && /^200/.test(x[2] || '') && fs.existsSync(path.join(ROOT, x[1].split('?')[0].replace(/^\//, ''))); })) return true;
    return fs.existsSync(path.join(ROOT, u.replace(/^\//, '')));
  };
  const broken = [];
  for (const p of pages) for (const m of all(/href="([^"]+)"/, read(outFile(p)))) if (!resolves(m[1])) broken.push(p.path + ' → ' + m[1]);
  for (const m of all(/href="(\/(?:learn\/[^"]*|ppc-automation-software\/|cross-platform-ad-management\/))"/, idx)) if (!resolves(m[1])) broken.push('index.html → ' + m[1]);
  check('every internal link on generated pages (and new links in index.html) resolves', broken.length === 0, broken);
  check('no generated page links into the private app (/app)', !pages.some((p) => /href="\/app/.test(read(outFile(p)))));
  const inbound = (target) => pages.some((p) => p.path !== target && read(outFile(p)).includes(`href="${target}"`)) || idx.includes(`href="${target}"`);
  check('no orphan pages: every generated page has an inbound link', pages.every((p) => inbound(p.path)), pages.filter((p) => !inbound(p.path)).map((p) => p.path));
  check('homepage nav + footer link to /learn/ and both solution pages', idx.includes('href="/learn/" class="lp-dd-item"') && /<footer class="site-foot"[\s\S]*?href="\/learn\/"/.test(idx) && idx.includes('href="/ppc-automation-software/"') && idx.includes('href="/cross-platform-ad-management/"'));

  console.log('\nC. index.html head, structured data, homepage');
  const headTitle = (idx.match(/<title>([^<]*)<\/title>/) || [])[1];
  check('static <head>: <title> and preview title/description = PAGE_SEO.landing (no raw vs rendered conflict on /)', headTitle === pageSeo.landing.title && idx.includes(`content="${pageSeo.landing.title}" id="ovOgTitle"`) && idx.includes(`<meta name="description" content="${pageSeo.landing.desc}">`));
  check('one canonical tag, homepage self-reference', all(/rel="canonical"/, idx).length === 1 && idx.includes('<link rel="canonical" href="https://joincamo.com/" id="ovCanonical">'));
  const idxLd = jsonLd(idx);
  const org = idxLd.find((x) => x['@type'] === 'Organization'), app = idxLd.find((x) => x['@type'] === 'SoftwareApplication');
  check('index.html JSON-LD parses; Organization "CAMO" with the former names as alternates', idxLd.length === 3 && org.name === 'CAMO' && org.alternateName.includes('OrivenAI'));
  check('PAGE_SEO titles unique and branded CAMO', new Set(Object.values(pageSeo).map((s) => s.title)).size === Object.keys(pageSeo).length && Object.values(pageSeo).every((s) => /CAMO/.test(s.title)));
  check('Google/Meta product pages target their commercial intent', /Google Ads Generator/.test(pageSeo['product-google-ads'].title) && /Facebook & Instagram Ad Generator/.test(pageSeo['product-meta-ads'].title));
  check('homepage: the workspace headline (2026-12 conversion spec), no eyebrow above it (CAMO final pass); the category is stated in the title', /<h1 class="ik-h1" id="ik-h1"><span>All your clients’ ads\.<\/span> <span>One place\.<\/span><\/h1>/.test(idx) && !/ik-hero__eyebrow/.test(idx) && !/ik-eyebrow">AI marketing platform/.test(idx) && /content="AI Ad Platform for Freelancers and Small Agencies \| CAMO" id="ovOgTitle"/.test(idx));
  // c_title: every indexed page's title, as rendered (suffix included), is 30–60
  // characters — long enough to say what the page is, short enough not to be cut.
  const tLen = (t) => [...String(t).replace(/&amp;/g, '&')].length;
  const seoOut = Object.entries(pageSeo).filter(([k, v]) => !v.noindex && k !== 'case-studies').filter(([, v]) => tLen(v.title) < 30 || tLen(v.title) > 60).map(([k, v]) => k + ' (' + tLen(v.title) + '): ' + v.title);
  check('PAGE_SEO: every indexed page has a 30–60 character title', seoOut.length === 0, seoOut);
  check('login/signup stay noindex', pageSeo.login.noindex === true && pageSeo.signup.noindex === true);

  console.log('\nD. Product facts match the product code');
  const ctx = { window: {}, document: { addEventListener() {}, querySelectorAll() { return []; }, getElementById() { return null; } }, console };
  vm.createContext(ctx); vm.runInContext(read('js/plans.js'), ctx);
  // The five period plans (Flex … Annual), by id.
  const P = {}; vm.runInContext('ORIVEN_PERIOD_PLANS', ctx).forEach((p) => { P[p.id] = p; });
  const C = vm.runInContext('typeof CREDIT_COSTS !== "undefined" ? CREDIT_COSTS : window.CREDIT_COSTS', ctx);
  const F = require(path.join(ROOT, 'tools/seo/facts.js'));
  check('plan prices on public pages = plans.js', F.plans.every((p) => P[p.id] && Number(P[p.id].price) === p.price), F.plans.map((p) => [p.id, P[p.id] && P[p.id].price]));
  check('image/video ad credit costs = plans.js', F.costs.imageAd === C.imageAdComplete && (C.videoAdComplete == null || F.costs.videoAd === C.videoAdComplete), [C.imageAdComplete, C.videoAdComplete]);
  const byName = (n) => Object.values(P).find((p) => 'CAMO ' + p.name === n);
  check('SoftwareApplication offers in index.html = plans.js (all five, VAT-inclusive price)', app.offers.offers.length === Object.keys(P).length && app.offers.offers.every((o) => byName(o.name) && Number(byName(o.name).price) === Number(o.price)), app.offers.offers.map((o) => [o.name, o.price]));
  const allHtml = pages.map((p) => read(outFile(p))).join('\n');
  check('pages never claim Autopilot on TikTok/Pinterest or features that don’t exist for agencies (workspaces are live; team seats left the app 2026-12-16; since 2026-12-16 there is a PDF report per client, with a CAMO line; white label and a client portal do not exist)', !/autopilot[^.]{0,60}(tiktok|pinterest)[^.]{0,30}(yes|support)/i.test(text(allHtml)) && !/white-label (reports )?included|your own branded|branded client reports|separate bill per client/i.test(text(allHtml)) && /a PDF report for each client, with a small CAMO line at the bottom\. There is no separate client portal/.test(text(read('home.html'))));

  console.log('\nE. sitemap.xml and robots.txt');
  const sm = read('sitemap.xml');
  const locs = all(/<loc>([^<]+)<\/loc>/, sm).map((m) => m[1]);
  check('sitemap well-formed (urlset, one <loc> per <url>)', /^<\?xml version="1.0" encoding="UTF-8"\?>\s*<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/.test(sm) && sm.trim().endsWith('</urlset>') && all(/<url>/, sm).length === locs.length && all(/<url>/, sm).length === all(/<\/url>/, sm).length);
  check('sitemap URLs unique, absolute, https://joincamo.com', new Set(locs).size === locs.length && locs.every((l) => l.startsWith(ORIGIN + '/')));
  check('sitemap includes every generated page', pages.every((p) => locs.includes(ORIGIN + p.path)));
  check('sitemap has no private, auth or noindex URLs', !locs.some((l) => /\/(app|login|signup|onboarding|plan)(\/|$)/.test(l.replace(ORIGIN, ''))));
  check('every sitemap URL is a real route', locs.every((l) => { const u = l.replace(ORIGIN, ''); return u === '/' || gen.has(u) || spa.has(u); }), locs.filter((l) => { const u = l.replace(ORIGIN, ''); return !(u === '/' || gen.has(u) || spa.has(u)); }));
  check('every sitemap URL has a real lastmod date', all(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/, sm).length === all(/<loc>/, sm).length);
  const rb = read('robots.txt');
  check('robots.txt: allows the site, blocks /app, points to the sitemap', /User-agent: \*/.test(rb) && /Disallow: \/app\b/.test(rb) && /Sitemap: https:\/\/joincamo\.com\/sitemap\.xml/.test(rb) && !/Disallow: \/(learn|ppc|cross)/.test(rb) && !/Disallow: \/\s*$/m.test(rb));

  console.log('\nF. Edge function (crawler-visible metadata for SPA routes)');
  const edgeSrc = read('netlify/edge-functions/seo-meta.js');
  const tmp = path.join(require('os').tmpdir(), 'seo-meta-' + process.pid + '.mjs');
  fs.writeFileSync(tmp, edgeSrc);
  const E = await import('file://' + tmp.replace(/\\/g, '/'));
  fs.unlinkSync(tmp);
  const routes = Object.keys(E.ROUTES);
  check('edge routes = only the app entry points still served from index.html (/login, /signup); marketing routes are prerendered files', JSON.stringify([...routes].sort()) === JSON.stringify(['/login', '/signup']));
  check('config.path lists exactly those routes; onError bypass', JSON.stringify([...E.config.path].sort()) === JSON.stringify([...routes].sort()) && E.config.onError === 'bypass');
  let allOk = true; const bad = [];
  for (const r of routes) {
    const out = E.rewriteHead(idx, r); const s = E.ROUTES[r];
    const e = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const ok = out.includes(`<title>${e(s.title)}</title>`) && out.includes(`<meta name="description" content="${e(s.desc)}">`)
      && out.includes(`<link rel="canonical" href="${ORIGIN + r}" id="ovCanonical">`) && out.includes(`content="${ORIGIN + r}" id="ovOgUrl"`)
      && out.includes(`content="${e(s.title)}" id="ovOgTitle"`) && out.includes(`content="${e(s.desc)}" id="ovTwDesc"`)
      && out.includes(`content="${s.noindex ? 'noindex, follow' : 'index, follow'}" id="ovRobotsMeta"`);
    const changed = idx.split('\n').filter((l, i) => l !== out.split('\n')[i]).length;
    if (!ok || changed > 9 || out.length < idx.length - 2000) { allOk = false; bad.push([r, ok, changed]); }
  }
  check('every SPA route: own title, description, canonical, OG/Twitter, robots in the HTML; nothing else changed', allOk, bad);
  check('/pricing is a prerendered file with its own canonical (not handled by the edge function)', !E.ROUTES['/pricing'] && read('pricing.html').includes('href="https://joincamo.com/pricing" id="ovCanonical"'));
  check('/login and /signup are noindex in the HTML itself', /content="noindex, follow" id="ovRobotsMeta"/.test(E.rewriteHead(idx, '/login')) && /content="noindex, follow" id="ovRobotsMeta"/.test(E.rewriteHead(idx, '/signup')));
  check('unknown path / homepage untouched', E.rewriteHead(idx, '/') === idx && E.rewriteHead(idx, '/nope') === idx);
  const mkRes = (body, type, status) => new Response(body, { status: status || 200, headers: { 'content-type': type, 'content-length': String(body.length), etag: 'x' } });
  const call = async (p, res) => E.default(new Request(ORIGIN + p), { next: async () => res });
  let r = await call('/login', mkRes(idx, 'text/html; charset=UTF-8'));
  const body = await r.text();
  check('handler: HTML 200 rewritten, stale content-length/etag dropped', body.includes('href="https://joincamo.com/login" id="ovCanonical"') && !r.headers.get('content-length') && !r.headers.get('etag') && r.status === 200);
  r = await call('/login', mkRes('{}', 'application/json'));
  check('handler: non-HTML passes through unchanged', (await r.text()) === '{}');
  r = await call('/learn/', mkRes(idx, 'text/html'));
  check('handler: routes it does not own are not touched (returns nothing → Netlify continues)', r === undefined);

  console.log('\nG. Shared navbar, blog URLs, article dates and contents');
  const navSrc = idx.slice(idx.indexOf('<nav class="lp-nav" id="lpNav">'), idx.indexOf('<!-- Mobile menu'));
  const navLabels = (h) => all(/<(?:button class="lp-dd-trig"[^>]*|a href="[^"]*" class="lp-(?:nav-link|dd-item)"[^>]*)>([\s\S]*?)<\/(?:button|a)>/, h).map((m) => text(m[1]));
  const siteLabels = navLabels(navSrc);
  const navBad = pages.filter((p) => {
    const h = read(outFile(p));
    return !(h.includes('<body data-lpnav="1">') && h.includes('<nav class="lp-nav" id="lpNav">') && h.includes('<div class="lp-mobile-menu" id="lpMobileMenu">')
      && h.includes('href="/css/site-nav.css"') && h.includes('src="/js/site-nav.js"') && !h.includes('class="sp-nav"')
      && h.includes('<a href="/login" class="lp-nav-login">') && h.includes('<a href="/signup" class="lp-cta-btn"') && !/href="#"|lpHandleLogin|lpGetStarted/.test(h)
      && JSON.stringify(navLabels(h.slice(h.indexOf('<nav class="lp-nav"'), h.indexOf('<div class="lp-mobile-menu"')))) === JSON.stringify(siteLabels));
  }).map((p) => p.path);
  check('every static page uses the site’s main navbar (same items as index.html), not a separate one', navBad.length === 0 && siteLabels.length > 10, navBad);
  check('main navbar logo leads to the homepage', /<a href="\/" class="lp-logo"[^>]*>/.test(read('learn/index.html')));
  const navCss = read('css/site-nav.css');
  check('css/site-nav.css carries the navbar rules (#lpNav shown via data-lpnav, dropdowns, mobile menu)', /body\[data-lpnav="1"\] #lpNav\{display: flex !important;\}/.test(navCss) && /\.lp-dropdown\{/.test(navCss) && /\.lp-mobile-menu\{/.test(navCss) && navCss.length < 60000, navCss.length);
  check('js/site-nav.js defines the handlers the copied markup calls', /window\.lpMmToggle\s*=/.test(read('js/site-nav.js')) && /window\.lpCloseMm\s*=/.test(read('js/site-nav.js')));
  const blogPages = pages.filter((p) => p.path.startsWith('/blog/'));
  check('blog posts keep their original URLs: /blog/<slug>, served from blog/<slug>.html, self-canonical', blogPages.length === 3 && blogPages.every((p) => /^\/blog\/[a-z0-9-]+$/.test(p.path) && outFile(p) === p.path.slice(1) + '.html' && read(outFile(p)).includes(`<link rel="canonical" href="${ORIGIN + p.path}">`)), blogPages.map((p) => p.path));
  check('blog post URLs are no longer rewritten by the edge function or routed by the app', blogPages.every((p) => !E.ROUTES[p.path]) && /var blogSlugs = \{\};/.test(idx));
  check('the /blog page links to each post as a plain link (no modal)', blogPages.every((p) => idx.includes(`<a href="${p.path}" class="ov-blog-art-btn">`)) && !/ovBlogModalOpen\(\d\);return false/.test(idx));
  check('blog posts keep their first publication date and show the update', blogPages.every((p) => p.datePublished === '2026-07-13' && p.dateModified > p.datePublished && read(outFile(p)).includes(`<meta property="article:modified_time" content="${p.dateModified}">`) && read(outFile(p)).includes(`Updated <time datetime="${p.dateModified}">`)));
  const arts = pages.filter((p) => p.kind === 'article');
  check('every article has article:published_time and article:modified_time', arts.every((p) => /article:published_time/.test(read(outFile(p))) && /article:modified_time/.test(read(outFile(p)))));
  const tocBad = [];
  for (const p of arts) {
    const h = read(outFile(p));
    const ids = all(/<h2 id="([^"]+)">/, h).map((m) => m[1]);
    const links = all(/<a href="#([^"]+)">/, h.slice(h.indexOf('<nav class="sp-toc"'), h.indexOf('</nav>', h.indexOf('<nav class="sp-toc"')))).map((m) => m[1]);
    if (new Set(ids).size !== ids.length || (links.length && !links.every((l) => ids.includes(l))) || (ids.length >= 4 && !links.length)) tocBad.push(p.path);
  }
  check('article contents: unique heading ids, every "On this page" link resolves', tocBad.length === 0, tocBad);
  check('one topic per article (unique about, h1 and crumb)', new Set(arts.map((p) => p.about)).size === arts.length && new Set(arts.map((p) => p.h1)).size === arts.length && new Set(arts.map((p) => p.crumb)).size === arts.length);
  check('Learn hub links every Learn article and blog post', [...arts].every((p) => read('learn/index.html').includes(`href="${p.path}"`)));
  check('heading order: one h1, no h3 before the first h2 in any article body', arts.every((p) => { const b = read(outFile(p)).split('<article class="sp-article">')[1] || ''; return !/^[\s\S]*?<h3/.test(b.split('<h2')[0]); }));

  console.log(`\n${pass + fail} checks run, ${pass} passed, ${fail} failed.`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('CRASH', e && e.stack || e); process.exit(1); });
