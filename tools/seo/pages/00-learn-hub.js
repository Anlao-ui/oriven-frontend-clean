// Hub — /learn/: every guide grouped by topic, links to the commercial
// pages, and the canonical "About CAMO" answers (what it is, who it's
// for, what it can do, plans) in plain HTML for answer engines.
const F = require('../facts');
module.exports = {
  path: '/learn/',
  kind: 'hub',
  lastmod: '2026-12-10',
  title: 'Learn AI Advertising: Guides and How-Tos | CAMO',
  ogTitle: 'CAMO Learn: practical advertising guides',
  description: 'Practical guides to AI advertising: creating and testing ads, competitor research, PPC automation, and Google, Meta, TikTok, Pinterest, Snapchat and ChatGPT ads.',
  crumb: 'Learn',
  teaser: 'Guides to AI advertising, PPC automation and ad platforms.',
  eyebrow: 'Learn',
  h1: 'Practical guides to AI advertising and PPC',
  lede: 'Clear explanations of how AI advertising, PPC automation and the major ad platforms work, including where automation helps and where it needs limits.',
  secondary: { href: '/', label: 'What is CAMO?' },
  body: `
<section class="sp-section" aria-labelledby="g1"><div class="sp-wrap">
  <div class="sp-hub-group"><h2 id="g1">AI advertising</h2><div class="sp-related">
    <a href="/learn/what-is-an-ai-advertising-platform/"><strong>What is an AI advertising platform?</strong><span>What the category covers, what AI does well in advertising, and its limits.</span></a>
    <a href="/learn/best-ai-advertising-tools-for-small-business/"><strong>The best AI advertising tools for small businesses</strong><span>Which kinds of AI ad tools exist, what they’re good at, and how to choose.</span></a>
    <a href="/learn/adcreative-ai-alternatives/"><strong>AdCreative.ai alternatives</strong><span>Six alternatives, sorted by the job you need done.</span></a>
    <a href="/learn/madgicx-alternatives/"><strong>Madgicx alternatives</strong><span>Five options, from Meta’s own tools to platforms that also cover Google and TikTok.</span></a>
    <a href="/learn/smartly-io-alternatives/"><strong>Smartly.io alternatives for small teams</strong><span>Self-serve options for smaller budgets, compared by channel.</span></a>
    <a href="/learn/revealbot-alternatives/"><strong>Revealbot (Birch) alternatives</strong><span>Five options for ad automation, from native rules to all-in-one tools.</span></a>
    <a href="/learn/adespresso-alternatives/"><strong>AdEspresso alternatives</strong><span>Five options, including tools beyond Facebook and Instagram.</span></a>
    <a href="/learn/optmyzr-alternatives/"><strong>Optmyzr alternatives for small teams</strong><span>Four options for smaller accounts and social-first teams.</span></a>
    <a href="/learn/creatopy-alternatives/"><strong>Creatopy (The Brief) alternatives</strong><span>Five tools for making ads, and ones that also launch them.</span></a>
    <a href="/learn/predis-ai-alternatives/"><strong>Predis.ai alternatives</strong><span>Five AI ad tools compared by what you need.</span></a>
  </div></div>
  <div class="sp-hub-group"><h2 id="g6">Creating ads</h2><div class="sp-related">
    <a href="/learn/how-to-create-facebook-and-instagram-ads-with-ai/"><strong>How to create Facebook and Instagram ads with AI</strong><span>From brief to launch: objectives, formats, placements and what to check.</span></a>
    <a href="/learn/ai-ads-for-ecommerce/"><strong>AI ads for e-commerce</strong><span>Product imagery, copy, catalog ads and seasonal campaigns with AI.</span></a>
    <a href="/learn/how-to-research-competitor-ads/"><strong>How to research competitor ads</strong><span>Free ad libraries, what to look for, and turning it into a brief.</span></a>
    <a href="/learn/how-to-test-ad-creatives/"><strong>How to test ad creatives</strong><span>What to test first, how to read results, and when creative wears out.</span></a>
    <a href="/ad-copy-checker/"><strong>Ad copy checker (free tool)</strong><span>Paste your copy: limits, platform rules and weak spots, checked as you type.</span></a>
    <a href="/learn/ad-character-limits/"><strong>Ad character limits (with a free counter)</strong><span>Google, Meta, TikTok and Pinterest text limits, checked against each platform’s docs.</span></a>
  </div></div>
  <div class="sp-hub-group"><h2 id="g8">TikTok and Pinterest</h2><div class="sp-related">
    <a href="/learn/tiktok-ads-for-small-business/"><strong>TikTok ads for small business</strong><span>Budgets, video specs, the TikTok Pixel and a first campaign plan.</span></a>
    <a href="/learn/pinterest-ads-for-small-business/"><strong>Pinterest ads for small business</strong><span>When Pinterest fits, what to set up, and a first campaign plan.</span></a>
  </div></div>

  <div class="sp-hub-group"><h2 id="g2">PPC automation</h2><div class="sp-related">
    <a href="/learn/what-is-ppc-automation/"><strong>What is PPC automation?</strong><span>The types of PPC automation, rule-based vs AI, and the risks to manage.</span></a>
    <a href="/learn/how-to-automate-google-ads-safely/"><strong>How to automate Google Ads safely</strong><span>A checklist for Google Ads automation that doesn’t surprise you.</span></a>
  </div></div>
  <div class="sp-hub-group"><h2 id="g3">Meta Ads</h2><div class="sp-related">
    <a href="/learn/meta-pixel-vs-conversions-api/"><strong>Meta Pixel vs Conversions API</strong><span>Browser vs server tracking, deduplication, and why to use both.</span></a>
  </div></div>
  <div class="sp-hub-group"><h2 id="g9">Running ads for clients</h2><div class="sp-related">
    <a href="/learn/how-to-run-ads-for-clients/"><strong>How to run ads for clients</strong><span>From onboarding and access to tracking, launch and the monthly report.</span></a>
    <a href="/learn/how-to-manage-multiple-ad-accounts/"><strong>How to manage multiple ad accounts</strong><span>Partner access per platform, keeping clients apart, and one daily check.</span></a>
    <a href="/learn/ad-report-template-for-clients/"><strong>Ad report template for clients</strong><span>The sections, the figures that matter, and the mistakes to avoid.</span></a>
  </div></div>
  <div class="sp-hub-group"><h2 id="g4">Cross-platform advertising</h2><div class="sp-related">
    <a href="/learn/google-ads-vs-meta-ads/"><strong>Google Ads vs Meta Ads</strong><span>Search intent vs discovery: how the two platforms differ and when to use each.</span></a>
    <a href="/learn/how-to-manage-multiple-ad-platforms/"><strong>How to manage multiple ad platforms</strong><span>Shared briefs, naming and UTMs, honest reporting and budget decisions.</span></a>
  </div></div>
  <div class="sp-hub-group"><h2 id="g5">CAMO solutions</h2><div class="sp-related">
    <a href="/ppc-automation-software/"><strong>PPC automation software</strong><span>Rules that pause, resume, adjust budgets or ask first, on Google Ads and Meta Ads.</span></a>
    <a href="/ad-management-software-for-agencies/"><strong>For freelancers and small agencies</strong><span>A separate workspace per client, up to 50, with no extra cost per client.</span></a>
    <a href="/cross-platform-ad-management/"><strong>Cross-platform ad management</strong><span>One brief, adapted per platform, launched and followed from one workspace.</span></a>
    <a href="/pricing"><strong>Pricing</strong><span>Monthly or Annual, the same product in each.</span></a>
  </div></div>
  <div class="sp-hub-group"><h2 id="g7">From the CAMO blog</h2><div class="sp-related">
    <a href="/blog/what-you-can-do-with-camo"><strong>What you can do with CAMO</strong><span>A walkthrough of Control Center, Research, Create, Launch, Campaigns and Automations.</span></a>
    <a href="/blog/why-we-built-camo"><strong>Why we built CAMO</strong><span>The problem we saw, and the principles behind the product.</span></a>
    <a href="/blog/camo-is-now-live"><strong>CAMO is now live</strong><span>What CAMO is, what it does today, and how to get started.</span></a>
  </div></div>
</div></section>`,
  faqTitle: 'About CAMO',
  faq: [
    ['What is CAMO?', `<p>${F.canonical}</p>`],
    ['How does CAMO work?', '<p>You describe your business once in Control Center. In Create, you write a short brief and choose a platform; CAMO builds a campaign in that platform’s structure, with ad copy, targeting and image or video creative. Launch shows whether each draft is ready and publishes it to your own ad account when you choose. Campaigns tracks results, and Automations can schedule campaigns and apply rules you set.</p>'],
    ['Who is CAMO designed for?', '<p>Freelance ad specialists and small agencies who run ads for several clients on Google, Meta, TikTok, Pinterest, Snapchat or ChatGPT. Each client gets a separate workspace, up to 50, with no extra cost per client. Businesses that advertise for themselves use it too, with one workspace.</p>'],
    ['Can CAMO create image and video ads?', `<p>Yes. Create generates image ads and video ads in each platform’s formats. A complete image ad uses ${F.costs.imageAd} credits and a video ad ${F.costs.videoAd} credits.</p>`],
    ['Which ad platforms does CAMO support?', '<p>Google Ads (Search, Performance Max and Demand Gen), Meta Ads (Facebook and Instagram), TikTok Ads and Pinterest Ads. Campaigns are created and published through each platform’s official API. Automations work with campaigns in your connected ad accounts; what they can change depends on the platform and how the campaign is set up.</p>'],
    ['Does CAMO have a free plan?', '<p>No. CAMO is paid-only. ' + F.planLine.replace('Every plan includes the full product: ', 'Every plan includes the full product (') .replace('CAMO Chat. ', 'CAMO Chat). ') + '</p>'],
    ['Is CAMO the same product as OrivenAI?', '<p>Yes. CAMO is the new name of the AI advertising platform previously called OrivenAI, now at joincamo.com, operated from the Netherlands (KVK 42039993). It isn’t affiliated with other businesses that use the name Oriven.</p>'],
  ],
  related: [],
  cta: { title: 'Try what you’ve read about', text: 'Build your first campaign with any plan, from ' + F.fromPrice + ' for your first 14 days.', label: 'Get started' },
};
