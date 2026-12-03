# CHAMO: remaining "Oriven" references (inventory, 3 December 2026)

The product is called CHAMO everywhere a visitor or customer can see it: pages,
navigation, the app, page titles, the footer ("© 2026 CHAMO"), the web manifest,
favicons and the e-mail images. The references below are still there on purpose.
Changing any of them would break something that works today, or needs a decision
outside this frontend repo.

Counted with `git grep -i oriven` on branch `feat/chamo-final-cleanup`. About 1,270
of the matches are the domain `orivenai.com`.

## Kept: production and external identifiers

| Reference | Where | Why it stays |
|---|---|---|
| `orivenai.com`, `www.orivenai.com`, `contact@orivenai.com` | canonical URLs, sitemap.xml, robots.txt, JSON-LD, legal pages, contact links | This is the live domain and mailbox. DNS and e-mail may not change in this round. Changing canonicals without a domain move would hurt SEO. |
| `alternateName: OrivenAI / Oriven / Oriven AI` | JSON-LD in index.html, home.html, tools/seo/facts.js | Tells search engines that CHAMO is the former OrivenAI, so the old brand searches still lead to the site. |
| Legal entity and KVK 42039993 | footer, terms, privacy, refund, cookie pages | The registered business name and number. Legal text was not changed (brief). |
| Google Ads account "OrivenAI" (AW-18538836764) | js/consent.js comment | The name of the real ad account. |
| GitHub repos `oriven-frontend-clean`, `oriven-backand-clean`, Render/Netlify service names | js/supabase.js, js/demo-mode.js, js/site-analytics.js, docs | These are deployment and integration identifiers. Renaming them changes deploys. |
| OAuth / Stripe / Supabase settings | backend, dashboards | Not touched (brief). |

## Kept: code and storage identifiers (not visible)

| Reference | Examples | Why it stays |
|---|---|---|
| localStorage / sessionStorage keys | `oriven_plans`, `oriven_period_plans`, `oriven_settings`, `oriven_metrics`, `oriven_campaigns_*`, `oriven_fcused_*`, `oriven_dev` | Renaming them would drop every saved setting and draft in existing browsers. |
| Global JS names and flags | `ORIVEN_INTRO_OFFER`, `ORIVEN_GUARANTEE_TEXT`, `ORIVEN_WEEKLY_REPORT_LIVE`, `ORIVEN_PRICING`, `OrivenSpec`, `OrivenChat`, `orivenAppend` | Used between many scripts and by the backend responses; a rename is a code refactor, not branding. |
| File names | `js/orivenAgent.js`, `js/orivenWorkspace.js`, `js/orivenOps.js`, `js/orivenPlan.js`, `js/orivenRing.js`, `js/orivenContext.js`, `css/orivenWorkspace.css`, `css/orivenOps.css` | Referenced by app.html and cached by browsers; renaming is possible later as a separate refactor. |
| CSS class / token names | `.oriven-*`, `--oriven-text-dark`, `--oriven-accent-dark` | Internal names; colours are already CHAMO. |
| Blog URLs | `/blog/oriven-ai-is-now-live`, `/blog/why-we-built-oriven`, `/blog/what-you-can-do-with-oriven` | Public URLs that are indexed. A rename needs redirects. The posts are historical. |
| `assets/orivenlogo.png` | backend e-mail templates (production), comments | Production e-mails (password reset) load `https://orivenai.com/assets/orivenlogo.png`. Deleting it would break the logo in e-mails already sent and in the live backend. |
| `assets/films/orivenai-demo/` | untracked folder | The demo-video source folder (local only, not in git). |
| `oriven-backend` / `oriven-frontend` paths | tests, comments, backend server.js | The local folder names. See `C:\files\rename-to-CHAMO.ps1`. |

## Kept: history

| Reference | Why |
|---|---|
| Older docs in `docs/` (body text) | Historical audits and research. Their headings now read "CHAMO (formerly OrivenAI)". |
| Code comments mentioning OrivenAI | Explain where something came from. Not visible. |
| Tests asserting the former names | They check the alternateName and storage keys above. |

## Removed in this round

| What | Why it was safe |
|---|---|
| `assets/oriven-ring.svg`, `assets/orivenlogo-256.webp` | No reference in either repo. |
| `assets/orivenlogo-192.png`, `assets/orivenlogo-512.png` | Only the favicon test used them; the manifest uses `assets/chamo/chamo-icon-192.png` / `-512.png`. The test now checks those. |
| `C:\files\OrivenAI-screenshots` | No reference anywhere; moved to the Recycle Bin. |
| `C:\files\oriven-plans` | Moved to `Docs\05_DEVELOPMENT — Development & Engineering\Pricing plans (former oriven-plans)`; the folder went to the Recycle Bin. A code comment in the backend (`server/services/pricing.js:10`) still names the old path. The backend was not changed. |
