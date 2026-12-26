// ════════════════════════════════════════════════════════════════
// CAMO product facts for the static public pages — ONE place, so every
// page (and its structured data) describes the product the same way.
// Every value here is taken from the product code, not from marketing
// wishes. Keep in sync with:
//   js/plans.js (ORIVEN_PRICING, CREDIT_COSTS) — prices, credits, costs (read below, never retyped)
//   backend services/pricing.js + planEntitlements.js — one product, the same features in every plan
//   backend server.js (/api/publish/{google,meta,tiktok,pinterest,snapchat})
//   backend services/automations/* (engine, limits, platforms) + js/automations.js
// When a fact changes, change it here and re-run: node tools/seo/build.js
// ════════════════════════════════════════════════════════════════

const ORIGIN = 'https://joincamo.com';
const P = require('../../js/plans.js');

// The plans for sale (Monthly, Annual), with their facts written out for static pages.
const plans = P.ORIVEN_PERIOD_PLANS.map((p) => ({
  id: p.id, name: p.name, price: p.price, period: p.periodLabel, months: p.months, days: p.days, renews: !!p.renews,
  perMonth: p.months > 1 ? p.perMonth : null, instalments: p.instalments, creditsPerInstalment: p.creditsPerInstalment,
  creditCount: p.credits, credits: p.credits.toLocaleString('en-US') + ' credits',
}));
const euro = (n) => '€' + (Number.isInteger(n) ? String(n) : n.toFixed(2));
const monthly = plans.find((p) => p.id === 'monthly'), annual = plans.find((p) => p.id === 'annual');
// Monthly's first 14 days for €1 (js/plans.js ORIVEN_INTRO_OFFER).
const intro = P.ORIVEN_INTRO_OFFER && P.ORIVEN_INTRO_OFFER.enabled ? { price: P.ORIVEN_INTRO_OFFER.price, days: P.ORIVEN_INTRO_OFFER.days } : null;

// New customers can't connect Google Ads while Google reviews CAMO's access
// (js/adPlatforms.js). Shown on every generated page that mentions Google.
// After approval: set to '' and run node tools/seo/build.js.
const googleAdsNote = 'Connecting Google Ads opens soon, once Google has finished reviewing CAMO’s access. The other platforms are available now.';

module.exports = {
  googleAdsNote,
  // The canonical one-line description, used verbatim wherever CAMO is defined.
  canonical: 'CAMO is an AI advertising platform that helps businesses research their market, create image and video ads, launch campaigns on Google Ads, Meta Ads, TikTok Ads and Pinterest Ads, and automate routine campaign decisions with rules they control.',
  tagline: 'The AI advertising platform. Research, create, launch and automate ads from one workspace.',
  planLine: 'Every plan includes the full product: Research, Create, Launch, Campaigns, Automations and CAMO Chat. ' + (intro ? 'Start with 14 days for ' + euro(intro.price) + ', then ' : 'Monthly is ') + euro(monthly.price) + ' a month, cancel any time; or pay ' + euro(annual.price) + ' once for a year.',
  plans,
  euro,
  intro,
  monthly,
  annual,
  // The lowest price a visitor pays to start: the €1 first 14 days, else Monthly.
  fromPrice: euro(intro ? intro.price : monthly.price),
  monthlyPrice: euro(monthly.price),
  annualPrice: euro(annual.price),
  // The Weekly AI Performance Report is labelled "coming soon" until weekly
  // delivery is live in production (mirrors js/plans.js ORIVEN_WEEKLY_REPORT_LIVE).
  weeklyReportLive: false,
  // automationCreate: charged once per new automation; its checks and changes are free (pricing FEATURE_COSTS.automation).
  costs: { imageAd: P.CREDIT_COSTS.imageAdComplete, videoAd: P.CREDIT_COSTS.videoAdComplete, campaignDraft: P.CREDIT_COSTS.campaign, image: P.CREDIT_COSTS.imageAd, video: P.CREDIT_COSTS.videoAd, video10s: P.CREDIT_COSTS.videoAd10s, automationCreate: P.CREDIT_COSTS.automation, researchRun: P.CREDIT_COSTS.research, chatMessage: P.CREDIT_COSTS.chat, chatStep: P.CREDIT_COSTS.chatStep, websiteRefresh: P.CREDIT_COSTS.business, analysis: P.CREDIT_COSTS.intelligence },
  platforms: ['Google Ads', 'Meta Ads (Facebook and Instagram)', 'TikTok Ads', 'Pinterest Ads'],

  fmtDate(iso) {
    const d = new Date(iso + 'T12:00:00Z');
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  },

  organizationLd: {
    '@context': 'https://schema.org', '@type': 'Organization', '@id': ORIGIN + '/#organization',
    name: 'CAMO', alternateName: ['OrivenAI', 'Oriven', 'Oriven AI'], url: ORIGIN + '/',
    logo: ORIGIN + '/assets/camo/camo-icon-192.png', email: 'support@joincamo.com',
    description: 'CAMO (joincamo.com) is an AI advertising platform for researching, creating, launching and automating ad campaigns.',
  },

  // Prices from js/plans.js. No ratings, reviews or user counts: none exist.
  softwareLd: {
    '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'CAMO',
    applicationCategory: 'BusinessApplication', applicationSubCategory: 'Advertising software', operatingSystem: 'Web browser',
    url: ORIGIN + '/',
    description: 'AI advertising platform for researching markets, creating image and video ads, launching campaigns on Google Ads, Meta Ads, TikTok Ads and Pinterest Ads, and automating campaign rules.',
    offers: { '@type': 'AggregateOffer', priceCurrency: 'EUR', lowPrice: monthly.price.toFixed(2), highPrice: annual.price.toFixed(2), offerCount: plans.length,
      offers: plans.map((p) => p.renews
        ? { '@type': 'Offer', name: 'CAMO ' + p.name, price: p.price.toFixed(2), priceCurrency: 'EUR', description: 'Monthly subscription, ' + p.credits + ' a month, cancel any time' + (intro ? '; first 14 days ' + euro(intro.price) : '') + ' (excl. VAT)', url: ORIGIN + '/pricing',
            priceSpecification: { '@type': 'UnitPriceSpecification', price: p.price.toFixed(2), priceCurrency: 'EUR', billingDuration: 'P1M', unitCode: 'MON' } }
        : { '@type': 'Offer', name: 'CAMO ' + p.name, price: p.price.toFixed(2), priceCurrency: 'EUR', description: '12 months of access, ' + p.credits + ', one payment, no automatic renewal (excl. VAT)', url: ORIGIN + '/pricing' }) },
    publisher: { '@id': ORIGIN + '/#organization' },
  },

  // Existing (single-page-app) routes that generated pages may link to.
  sitePages: {
    '/': { name: 'CAMO home', description: 'The AI advertising platform: research, create, launch and automate ads.' },
    '/pricing': { name: 'Pricing', description: 'Two plans, the same product: Monthly (first 14 days €1, cancel any time) or Annual, paid once.' },
    '/faq': { name: 'FAQ', description: 'Answers about credits, plans and connecting ad accounts.' },
    '/blog': { name: 'Blog', description: 'Product updates and the story behind CAMO.' },
    '/autopilot': { name: 'Automations', description: 'Schedules and rules that switch campaigns on or off, pause, resume or adjust budgets within limits you set.' },
    '/create': { name: 'Create', description: 'Turn a brief into platform-ready image or video ad creative and campaign structure.' },
    '/launch': { name: 'Launch', description: 'Review each draft’s readiness and publish when you choose.' },
    '/research': { name: 'Research', description: 'Investigate a market, competitors and audiences, with sources.' },
    '/campaigns': { name: 'Campaigns', description: 'Follow live performance by platform, campaign and date range.' },
    '/solutions': { name: 'Solutions', description: 'Five reasons to use CAMO, each with its own page.' },
    '/product': { name: 'Supported platforms', description: 'Google Ads, Meta Ads, TikTok Ads and Pinterest Ads in one workspace.' },
    '/product/google-ads': { name: 'CAMO for Google Ads', description: 'Search, Performance Max and Demand Gen campaigns, created and launched from CAMO.' },
    '/product/meta-ads': { name: 'CAMO for Meta Ads', description: 'Facebook and Instagram campaigns, created and launched through Meta’s API.' },
    '/product/tiktok-ads': { name: 'CAMO for TikTok Ads', description: 'Vertical video ads prepared in CAMO and created on TikTok paused, ready for review.' },
    '/product/pinterest-ads': { name: 'CAMO for Pinterest Ads', description: 'Pins, campaigns and country targeting prepared in CAMO and created on Pinterest paused.' },
    '/product/snapchat-ads': { name: 'CAMO for Snapchat Ads', description: 'Full-screen image and video Snap Ads prepared in CAMO and created on Snapchat paused, with campaign reporting.' },
    '/product/chatgpt-ads': { name: 'CAMO for ChatGPT Ads', description: 'Chat-card ads for ChatGPT prepared in CAMO and created through the OpenAI Ads API paused, with campaign reporting.' },
    '/business': { name: 'Control Center', description: 'Your dashboard, marketing plan and business context in one place.' },
  },
};
