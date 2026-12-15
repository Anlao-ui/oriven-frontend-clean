// Commercial page — intent: "ad software without subscription" / "marketing
// software no subscription" / "pay once advertising tool" / "affordable ad
// management software". Facts: plans from js/plans.js via facts.js (paid
// once, no automatic renewal, credits expire with access), refund terms from
// the Refund Policy (14-day money-back guarantee on regular plans if no more
// than 20% of credits are used; Flex not refundable).
const F = require('../facts');
const C = F.costs;
const flex = F.plans[0];
const rows = F.plans.map((p) => `<tr><th scope="row">${p.name}</th><td>${F.euro(p.price)}</td><td>${p.period}</td><td>${p.credits}</td><td>${p.perMonth ? F.euro(p.perMonth) + ' a month' : '—'}</td></tr>`).join('\n      ');
module.exports = {
  path: '/ad-software-without-subscription/',
  kind: 'commercial',
  lastmod: '2026-12-15',
  title: 'Ad Software Without a Subscription: Pay Once | CAMO',
  ogTitle: 'Advertising software without a subscription',
  description: 'AI advertising software without a subscription: pay once for 14 days up to a year, get the full product, and nothing renews automatically. Plans from ' + F.fromPrice + '.',
  crumb: 'No subscription',
  teaser: 'Pay once for 14 days up to a year. The full product, and nothing renews automatically.',
  eyebrow: 'Pricing without a subscription',
  h1: 'Advertising software without a subscription',
  lede: 'Most ad tools want a monthly subscription that keeps charging long after the campaign is over. CAMO works differently: you pay once for a period of access, from 14 days to a year, and it simply ends. No renewal, nothing to cancel, no surprise charge.',
  secondary: { href: '/pricing', label: 'See all plans' },
  heroNote: 'Plans from ' + F.fromPrice + ' for 14 days. Every plan includes the full product.',
  body: `
<section class="sp-section" aria-labelledby="tldr-h"><div class="sp-wrap">
  <h2 id="tldr-h">In short</h2>
  <ul>
    <li><strong>Pay once:</strong> one payment buys a fixed period of access. When it ends, it ends.</li>
    <li><strong>Nothing to cancel:</strong> no automatic renewal, so no forgotten subscription and no cancellation hoops.</li>
    <li><strong>The full product in every plan:</strong> Research, Create, Launch, Campaigns, Automations and CAMO Chat.</li>
    <li><strong>Money-back guarantee:</strong> regular plans can be refunded in full within 14 days of your first purchase if you have used no more than 20% of the credits.</li>
  </ul>
</div></section>

<section class="sp-section" aria-labelledby="why-h"><div class="sp-wrap">
  <h2 id="why-h">Why pay once instead of monthly?</h2>
  <p>Small businesses rarely advertise at the same intensity all year. There is a launch, a seasonal sale, a quiet month. A subscription charges the same in all of them, and it is easy to keep paying for a tool you stopped using in March.</p>
  <p>With a one-time plan you buy access for the period you actually need: two weeks to try it or run a single campaign, a quarter for a season, a year if advertising is a constant. You always know the total cost in advance.</p>
</div></section>

<section class="sp-section" aria-labelledby="plans-h"><div class="sp-wrap">
  <h2 id="plans-h">The plans</h2>
  <div class="sp-table-wrap"><table class="sp-table">
    <thead><tr><th scope="col">Plan</th><th scope="col">One payment</th><th scope="col">Access</th><th scope="col">Credits</th><th scope="col">Works out at</th></tr></thead>
    <tbody>
      ${rows}
    </tbody>
  </table></div>
  <p>Prices exclude VAT. Credits are the usage balance for AI features: a complete image ad uses ${C.imageAd} credits, a video ad ${C.videoAd}, a Research report ${C.researchRun} and a CAMO Chat message ${C.chatMessage}. Unused credits expire when your access ends. Details are on the <a href="/pricing">pricing page</a> and in the <a href="/refund-policy">Refund Policy</a>.</p>
</div></section>

<section class="sp-section" aria-labelledby="inc-h"><div class="sp-wrap">
  <h2 id="inc-h">What every plan includes</h2>
  <div class="sp-grid">
    <div class="sp-card"><span class="sp-tag">Research</span><h3>Market and audience research</h3><p>Investigate your market, competitors and audience before you spend, with sources.</p></div>
    <div class="sp-card"><span class="sp-tag">Create</span><h3>AI ad generator</h3><p>Ad copy, images and video from a short brief. See the <a href="/ai-ad-generator/">AI ad generator</a>.</p></div>
    <div class="sp-card"><span class="sp-tag">Launch</span><h3>Five ad platforms</h3><p>Google Ads, Meta Ads, TikTok Ads, Pinterest Ads and Snapchat Ads, created paused through their official APIs.</p></div>
    <div class="sp-card"><span class="sp-tag">Campaigns</span><h3>One performance view</h3><p>Spend, clicks, conversions and return across platforms, side by side.</p></div>
    <div class="sp-card"><span class="sp-tag">Automations</span><h3>Rules you control</h3><p>Schedules and rules that pause, resume or adjust budgets within your limits. See <a href="/ppc-automation-software/">PPC automation</a>.</p></div>
    <div class="sp-card"><span class="sp-tag">Chat</span><h3>CAMO Chat</h3><p>AI assistants you can ask about your advertising and your next step.</p></div>
  </div>
</div></section>

<section class="sp-section" aria-labelledby="cmp-h"><div class="sp-wrap">
  <h2 id="cmp-h">One-time plan or subscription: the honest comparison</h2>
  <div class="sp-table-wrap"><table class="sp-table">
    <thead><tr><th scope="col"></th><th scope="col">CAMO one-time plan</th><th scope="col">Typical monthly subscription</th></tr></thead>
    <tbody>
      <tr><th scope="row">Charges again automatically</th><td class="sp-yes">Never</td><td>Every month until you cancel</td></tr>
      <tr><th scope="row">Total cost known in advance</th><td class="sp-yes">Yes</td><td>Depends on when you cancel</td></tr>
      <tr><th scope="row">Pause between campaigns</th><td class="sp-yes">Just don’t buy a new period</td><td>Cancel, then sign up again</td></tr>
      <tr><th scope="row">Unused credits roll over</th><td>No, they end with your access</td><td>Varies by tool</td></tr>
    </tbody>
  </table></div>
  <p>The trade-off: when your period ends, access and remaining credits end too, so pick a period that matches your plans. Starting small is fine; you can buy a longer plan whenever you need it.</p>
</div></section>`,
  faq: [
    ['Is CAMO a subscription?', '<p>No. Every plan is paid once for a fixed period, from 14 days to a year, and ends on its own. Nothing renews automatically and there is nothing to cancel.</p>'],
    ['What happens when my plan ends?', '<p>Your access and any unused credits end. Your campaigns keep running in your own ad accounts, because they live on the ad platforms, not in CAMO. You can buy a new plan at any time.</p>'],
    ['Can I get a refund?', '<p>Regular plans (Monthly, Quarterly, Semi-Annual and Annual) have a 14-day money-back guarantee if no more than 20% of the plan’s credits have been used. The ' + flex.name + ' plan isn’t eligible for a refund. The full terms are in the Refund Policy.</p>'],
    ['Is there a free plan or free trial?', '<p>There is no free plan. The ' + flex.name + ' plan, ' + F.euro(flex.price) + ' for ' + flex.period + ' with ' + flex.credits + ', is the low-cost way to try the full product.</p>'],
    ['Do all plans include the same features?', '<p>Yes. Every plan includes Research, Create, Launch, Campaigns, Automations and CAMO Chat. Plans differ in how long they last, how many credits they include and whether you can invite people: up to 10 per workspace, you included, on every plan except Flex.</p>'],
  ],
  related: ['/pricing', '/ai-ad-generator/', '/cross-platform-ad-management/', '/learn/best-ai-advertising-tools-for-small-business/', '/learn/what-is-an-ai-advertising-platform/', '/faq'],
  relatedTitle: 'Related',
  cta: { title: 'Pay once. Advertise everywhere.', text: 'The full product from ' + F.fromPrice + ' for 14 days. No subscription, no renewal.', label: 'Get started' },
};
