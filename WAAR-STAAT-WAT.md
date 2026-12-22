# CAMO frontend: waar staat wat

De website (joincamo.com) en de app (joincamo.com/app). Netlify zet `main` live; elke push kost credits.

## De app
| Wat | Waar |
|---|---|
| De hele app (één pagina, alle schermen) | `app.html` |
| Logica per scherm | `js/` (zie hieronder) |
| Opmaak per scherm | `css/`, zelfde naam als het js-bestand |
| Vertalingen (6 talen) | `js/*I18n.js` en `js/settings.js` |
| Demo-versie (/demo-app) | `app.html` met `js/demo-data.js` + `js/demo-mode.js` |
| Beheer (alleen voor jou) | `admin/` |

Belangrijkste js-bestanden per scherm:
- Navigatie en zijbalk: `appNav.js`, `pageRegistry.js`
- Dashboard: `dashboardV2.js`; Needs Attention: `needsAttention.js`
- AI Plans & Tasks: `planPages.js`, `controlCenter.js`
- Advertenties maken: `createFlow.js`, `createModes.js`, `create.js`
- Campagnes en Launch: `orivenWorkspace.js`, `orivenFlow.js`, `campaignSpec.js`, `launchReadiness.js`, `campaignsShell.js`
- Cijfers: `platformMetrics.js`, `campaignComparison.js`, `overviewCompare.js`, `metrics.js`
- Onderzoek: `research.js`, `audienceBuilder.js`, `competitorAnalysis.js`, `insights.js`
- Automations: `automations.js`, `autopilot.js`
- Ad Platforms (koppelen): `adPlatforms.js`, `adSettings.js`
- Werkruimtes per klant: `workspaces.js`, `workspaces-ui.js`, `workspace.js`
- Assistent: `orivenAgent.js`, `aiDock.js`
- Inloggen, betalen, onboarding: `auth.js`, `supabase.js`, `paywall.js`, `plans.js`, `onboardingFlow.js`

## De website
| Wat | Waar |
|---|---|
| Homepage (bron) | `index.html`; daarna `node tools/seo/prerender.js` draaien, dat maakt `home.html` |
| Losse pagina's | `*.html` in de hoofdmap (pricing, faq, about, …) en de mappen `product/`, `solutions/` |
| Leer-artikelen en SEO-pagina's | `learn/` en mappen als `free-ad-check/`; gemaakt door `tools/seo/` |
| Gedeelde kop en voet | `js/site-nav.js`, `js/site-top.js`, `css/site-chrome.css` |
| Adressen en doorverwijzingen | `_redirects` |
| Beelden, logo, video's | `assets/` |

## Overig
- `tests/`: automatische tests. Draai ze los: `node tests/<naam>.test.js`.
- `tools/`: scripts om pagina's, screenshots en logo's te maken.
- `docs/`: notities (een deel staat niet in git).
- `netlify/`: kleine serverfunctie voor Netlify.
