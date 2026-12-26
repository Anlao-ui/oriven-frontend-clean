// Commercial page — intent: "ad software without subscription" / "marketing
// software no subscription" / "pay once advertising tool" / "affordable ad
// management software". Facts: plans from js/plans.js via facts.js. Since
// 2026-12-18: Annual is one payment for 12 months with no automatic renewal;
// Monthly is a subscription you can cancel any time (first 14 days €1).
// Refund terms from the Refund Policy (Annual: 14-day money-back guarantee
// if no more than 20% of credits are used).
const F = require('../facts');
const C = F.costs;
const A = F.annual, M = F.monthly;
const saving = Math.round(M.price * 12 - A.price);
module.exports = {
  path: '/ad-software-without-subscription/',
  kind: 'commercial',
  lastmod: '2026-12-18',
  title: 'Ad Software Without a Subscription: Pay Once a Year | CAMO',
  ogTitle: 'Advertising software without a subscription',
  description: 'AI advertising software you can pay for once: ' + F.annualPrice + ' for a full year, the full product, and nothing renews automatically. Or go month by month and cancel any time.',
  crumb: 'No subscription',
  teaser: 'Pay once for a year, or go month by month and cancel any time. The full product either way.',
  eyebrow: 'Pricing without a subscription',
  h1: 'Advertising software without a subscription',
  lede: 'Many ad tools lock you into a subscription that keeps charging after the campaign is over. With CAMO you can pay once for a full year and nothing renews. Prefer to stay flexible? Monthly can be cancelled any time, in one click.',
  secondary: { href: '/pricing', label: 'See both plans' },
  heroNote: 'Annual: ' + F.annualPrice + ' once for 12 months. Monthly: ' + F.fromPrice + ' for your first 14 days, then ' + F.monthlyPrice + ' a month.',
  body: `
<section class="sp-section" aria-labelledby="tldr-h"><div class="sp-wrap">
  <h2 id="tldr-h">In short</h2>
  <ul>
    <li><strong>Pay once:</strong> Annual is one payment of ${F.annualPrice} for twelve months. When the year ends, it ends.</li>
    <li><strong>Nothing to cancel:</strong> Annual doesn’t renew, so there’s no forgotten subscription and no surprise charge.</li>
    <li><strong>Or stay flexible:</strong> Monthly is ${F.monthlyPrice} a month and you cancel in Settings whenever you want.</li>
    <li><strong>Money-back guarantee:</strong> Annual can be refunded in full within 14 days if you have used no more than 20% of its credits.</li>
  </ul>
</div></section>

<section class="sp-section" aria-labelledby="why-h"><div class="sp-wrap">
  <h2 id="why-h">Why pay once instead of monthly?</h2>
  <p>A one-time payment means you know the total cost up front and never have to think about cancelling. Over a year, Annual also costs ${F.euro(saving)} less than twelve months of Monthly.</p>
  <p>If you don’t yet know whether you’ll advertise all year, start with Monthly: your first 14 days cost ${F.fromPrice}, and you can stop at the end of any month you paid for.</p>
</div></section>

<section class="sp-section" aria-labelledby="plans-h"><div class="sp-wrap">
  <h2 id="plans-h">The plans</h2>
  <div class="sp-table-wrap"><table class="sp-table">
    <thead><tr><th scope="col">Plan</th><th scope="col">Price</th><th scope="col">How you pay</th><th scope="col">Credits</th></tr></thead>
    <tbody>
      <tr><th scope="row">${A.name}</th><td>${F.euro(A.price)}</td><td>Once, for 12 months; no automatic renewal</td><td>${A.credits}, in 12 monthly parts</td></tr>
      <tr><th scope="row">${M.name}</th><td>${F.euro(M.price)} a month</td><td>Each month until you cancel${F.intro ? '; first 14 days ' + F.fromPrice : ''}</td><td>${M.credits} a month</td></tr>
    </tbody>
  </table></div>
  <p>Prices exclude VAT. Credits are the usage balance for AI features: a complete image ad uses ${C.imageAd} credits, a video ad ${C.videoAd}, a Research report ${C.researchRun} and a CAMO Chat message ${C.chatMessage}. Unused credits expire when your access ends. Details are on the <a href="/pricing">pricing page</a> and in the <a href="/refund-policy">Refund Policy</a>.</p>
</div></section>

<section class="sp-section" aria-labelledby="inc-h"><div class="sp-wrap">
  <h2 id="inc-h">What every plan includes</h2>
  <div class="sp-grid">
    <div class="sp-card"><span class="sp-tag">Research</span><h3>Market and audience research</h3><p>Investigate your market, competitors and audience before you spend, with sources.</p></div>
    <div class="sp-card"><span class="sp-tag">Create</span><h3>AI ad generator</h3><p>Ad copy, images and video from a short brief. See the <a href="/ai-ad-generator/">AI ad generator</a>.</p></div>
    <div class="sp-card"><span class="sp-tag">Launch</span><h3>Five ad platforms</h3><p>Google Ads, Meta Ads, TikTok Ads, Pinterest Ads, Snapchat Ads and ChatGPT Ads, created paused through their official APIs.</p></div>
    <div class="sp-card"><span class="sp-tag">Campaigns</span><h3>One performance view</h3><p>Spend, clicks, conversions and return across platforms, side by side.</p></div>
    <div class="sp-card"><span class="sp-tag">Automations</span><h3>Rules you control</h3><p>Schedules and rules that pause, resume or adjust budgets within your limits. See <a href="/ppc-automation-software/">PPC automation</a>.</p></div>
    <div class="sp-card"><span class="sp-tag">Chat</span><h3>CAMO Chat</h3><p>AI assistants you can ask about your advertising and your next step.</p></div>
  </div>
</div></section>

<section class="sp-section" aria-labelledby="cmp-h"><div class="sp-wrap">
  <h2 id="cmp-h">Annual or Monthly: the honest comparison</h2>
  <div class="sp-table-wrap"><table class="sp-table">
    <thead><tr><th scope="col"></th><th scope="col">Annual (one payment)</th><th scope="col">Monthly</th></tr></thead>
    <tbody>
      <tr><th scope="row">Charges again automatically</th><td class="sp-yes">Never</td><td>Every month until you cancel</td></tr>
      <tr><th scope="row">Total cost known in advance</th><td class="sp-yes">Yes, ${F.annualPrice}</td><td>${F.monthlyPrice} for each month you keep it</td></tr>
      <tr><th scope="row">Stop between campaigns</th><td>Access runs for the full year</td><td class="sp-yes">Cancel any time, in Settings</td></tr>
      <tr><th scope="row">Unused credits roll over</th><td>No, they end with your access</td><td>No, they end with your access</td></tr>
    </tbody>
  </table></div>
  <p>The trade-off: Annual is cheaper per month but runs for a full year; Monthly costs more per month but you can stop whenever you want.</p>
</div></section>`,
  faq: [
    ['Is CAMO a subscription?', '<p>You choose. Annual is one payment for twelve months and doesn’t renew. Monthly is a subscription you can cancel any time in Settings → Plan.</p>'],
    ['What happens when Annual ends?', '<p>Your access and any unused credits end, and nothing is charged. Your campaigns keep running in your own ad accounts, because they live on the ad platforms, not in CAMO. You can choose a plan again at any time.</p>'],
    ['Can I get a refund?', '<p>Annual has a 14-day money-back guarantee if no more than 20% of its credits have been used. Monthly can be cancelled any time, so you’re not charged for the next month. The full terms are in the Refund Policy.</p>'],
    ['Is there a free plan or free trial?', '<p>There is no free plan. New customers pay ' + F.fromPrice + ' for their first 14 days on Monthly, with the full product, and can cancel before it renews.</p>'],
    ['Do both plans include the same features?', '<p>Yes. Both include Research, Create, Launch, Campaigns, Automations and CAMO Chat, and both let you invite up to 10 people per workspace. They differ only in how you pay.</p>'],
  ],
  related: ['/pricing', '/ai-ad-generator/', '/cross-platform-ad-management/', '/learn/best-ai-advertising-tools-for-small-business/', '/learn/what-is-an-ai-advertising-platform/', '/faq'],
  relatedTitle: 'Related',
  cta: { title: 'Pay once. Advertise all year.', text: 'Annual is ' + F.annualPrice + ' once for twelve months, or start Monthly at ' + F.fromPrice + ' for your first 14 days.', label: 'Get started' },
};
