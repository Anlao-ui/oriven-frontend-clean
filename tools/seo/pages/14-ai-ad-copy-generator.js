// Commercial page — intent: "AI ad copy generator" / "Facebook ad copy
// generator" / "Google ads copy generator". Facts: Create with AI writes copy
// from the business profile and website; checked against each platform's
// rules; Creative Testing varies headlines, hooks, descriptions and calls to
// action. Credit costs from js/plans.js (an ad draft = campaignDraft; a
// complete image ad = draft plus image).
const F = require('../facts');
const C = F.costs;
const M = F.monthly;
module.exports = {
  path: '/ai-ad-copy-generator/',
  kind: 'commercial',
  lastmod: '2026-12-22',
  title: 'AI Ad Copy Generator for Google, Facebook & TikTok | CAMO',
  ogTitle: 'AI ad copy generator that fits every platform’s limits',
  description: 'AI ad copy generator for Facebook ad text, Google Ads headlines and descriptions, and TikTok. In your brand voice and within each platform’s character limits.',
  crumb: 'AI ad copy generator',
  teaser: 'Headlines, primary text and calls to action in your brand voice, within every character limit.',
  eyebrow: 'AI ad copy',
  h1: 'AI ad copy generator that fits every platform',
  lede: 'Good ad copy is short, specific and different on every platform. CAMO writes headlines, primary text, descriptions and calls to action from what it knows about your business, keeps them within each platform’s character limits and puts them straight into a campaign you can launch.',
  secondary: { href: '/learn/ad-character-limits/', label: 'See the character limits' },
  heroNote: 'An ad draft with AI copy uses ' + C.campaignDraft + ' credits. Plans from ' + F.fromPrice + ' for your first 14 days.',
  body: `
<section class="sp-section" aria-labelledby="tldr-h"><div class="sp-wrap">
  <h2 id="tldr-h">In short</h2>
  <ul>
    <li><strong>What it writes:</strong> headlines, primary text, descriptions, hooks and calls to action, plus Google Ads keywords, callouts and structured snippets.</li>
    <li><strong>In your voice:</strong> written from your business profile and website, not from a generic template.</li>
    <li><strong>Within the limits:</strong> checked against the platform’s rules before you save, such as 30-character Google headlines and 90-character descriptions.</li>
    <li><strong>Ready to run:</strong> the copy lands in a campaign on Google, Meta, TikTok, Pinterest, Snapchat or ChatGPT, created paused.</li>
  </ul>
</div></section>

<section class="sp-section" aria-labelledby="why-h"><div class="sp-wrap">
  <h2 id="why-h">The problem with copy from a chatbot</h2>
  <p>A general chatbot can write a headline. It doesn’t know that a Google Ads headline stops at 30 characters, that a responsive search ad needs several headlines that work in any order, or that TikTok ad text stops at 100 characters. It also forgets your brand between sessions, so every ad sounds a little different.</p>
  <p>CAMO keeps your business context, so the tone stays the same across platforms, and it writes to the format of the ad you are building. You get copy you can launch, not copy you still have to cut down and paste into five ad managers.</p>
</div></section>

<section class="sp-section" aria-labelledby="what-h"><div class="sp-wrap">
  <h2 id="what-h">What the AI writes, per platform</h2>
  <div class="sp-table-wrap"><table class="sp-table">
    <thead><tr><th scope="col">Platform</th><th scope="col">Copy CAMO writes</th></tr></thead>
    <tbody>
      <tr><th scope="row">Google Ads</th><td>Responsive search ads (headlines up to 30 characters, descriptions up to 90), keywords with match types, negative keywords, callouts, structured snippets and sitelinks; headlines and descriptions for Performance Max and Demand Gen</td></tr>
      <tr><th scope="row">Facebook &amp; Instagram</th><td>Headline, primary text and call to action for image ads</td></tr>
      <tr><th scope="row">TikTok</th><td>A hook and ad text up to 100 characters, with a call to action</td></tr>
      <tr><th scope="row">Pinterest</th><td>Pin titles, descriptions and alt text</td></tr>
      <tr><th scope="row">Snapchat</th><td>A headline up to 34 characters, your brand name and a call to action for full-screen Snap Ads</td></tr>
    </tbody>
  </table></div>
  <p>The full list of limits per platform is in our guide to <a href="/learn/ad-character-limits/">ad character limits</a>.</p>
</div></section>

<section class="sp-section" aria-labelledby="ex-h"><div class="sp-wrap">
  <h2 id="ex-h">Google Ads headline and Facebook ad copy examples</h2>
  <p>The same offer, written for three platforms. We wrote these examples for a made-up linen shirt shop, to show what fits where.</p>
  <div class="sp-table-wrap"><table class="sp-table">
    <thead><tr><th scope="col">Field</th><th scope="col">Example</th><th scope="col">Limit</th></tr></thead>
    <tbody>
      <tr><th scope="row">Google Ads headlines</th><td>Linen Shirts in 12 Colours<br>Ships in 24 Hours<br>Free Returns for 30 Days</td><td>30 characters each</td></tr>
      <tr><th scope="row">Google Ads description</th><td>Light linen shirts for warm days, in sizes XS to 3XL. Order today, wear it this week.</td><td>90 characters</td></tr>
      <tr><th scope="row">Facebook primary text</th><td>Too warm for cotton? Our linen shirts weigh 160 grams and dry overnight. Pick one of 12 colours and send it back free within 30 days.</td><td>50 to 150 recommended</td></tr>
      <tr><th scope="row">Facebook headline</th><td>Linen shirts from €49</td><td>27 recommended</td></tr>
      <tr><th scope="row">TikTok ad text</th><td>The shirt you’ll wear all summer. Shop 12 colours.</td><td>100 characters in CAMO</td></tr>
    </tbody>
  </table></div>
  <p>Already have copy? Test it for free in the <a href="/ad-copy-checker/">ad copy checker</a>.</p>
</div></section>

<section class="sp-section" aria-labelledby="test-h"><div class="sp-wrap">
  <h2 id="test-h">Write several versions, keep the best</h2>
  <div class="sp-grid">
    <div class="sp-card"><span class="sp-tag">Variations</span><h3>Different angles</h3><p>Creative Testing varies headlines, hooks, descriptions and calls to action, so you can compare a price-led and a benefit-led version side by side.</p></div>
    <div class="sp-card"><span class="sp-tag">Context</span><h3>Your brand, every time</h3><p>Every version is written from the same business profile, so the tone stays consistent while the angle changes.</p></div>
    <div class="sp-card"><span class="sp-tag">Library</span><h3>Copy you can reuse</h3><p>Chosen versions go to My Creatives, where you can copy the text or use it in the next campaign.</p></div>
  </div>
  <p>Not sure how to run the test? Read <a href="/learn/how-to-test-ad-creatives/">how to test ad creatives on a small budget</a>.</p>
</div></section>

<section class="sp-section" aria-labelledby="cost-h"><div class="sp-wrap">
  <h2 id="cost-h">What it costs</h2>
  <p>An ad draft with AI-written copy and campaign structure uses ${C.campaignDraft} credits. Add an AI image and it becomes a complete image ad at ${C.imageAd} credits; a complete video ad uses ${C.videoAd}. Credits come with your plan: ${M.credits} a month on Monthly (${F.euro(M.price)} a month, cancel any time). See <a href="/pricing">all plans</a>.</p>
</div></section>`,
  faq: [
    ['What is an AI ad copy generator?', '<p>An AI ad copy generator writes the text of an ad, such as headlines, primary text, descriptions and calls to action, from a short description of your product. CAMO also keeps the copy within each platform’s character limits and puts it into a campaign you can launch.</p>'],
    ['Can it write Google Ads headlines and descriptions?', '<p>Yes. For Search campaigns CAMO writes responsive search ads with headlines up to 30 characters and descriptions up to 90, together with keywords, negative keywords, callouts and structured snippets.</p>'],
    ['Does it write Facebook ad copy?', '<p>Yes. For Facebook and Instagram image ads CAMO writes the headline, primary text and call to action, then creates the campaign through Meta’s API, paused.</p>'],
    ['Can I write the copy myself?', '<p>Yes. You can edit everything the AI writes, or build the ad manually with the fields each platform requires. Switching between AI and manual keeps your work.</p>'],
  ],
  related: ['/ad-copy-checker/', '/ai-ad-generator/', '/learn/ad-character-limits/', '/learn/how-to-test-ad-creatives/', '/product/google-ads', '/product/meta-ads', '/free-ad-check/'],
  relatedTitle: 'Related',
  cta: { title: 'Get ad copy you can launch today', text: 'AI copy, creative and campaigns, from ' + F.fromPrice + ' for your first 14 days.', label: 'Get started' },
};
