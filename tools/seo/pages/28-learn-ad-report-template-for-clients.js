// Article — intent: "facebook ads report template" / "google ads report
// template" / "ads report template" / "meta ads report template" (Google
// autocomplete, 2026-12). Supports the PDF report per workspace.
module.exports = {
  path: '/learn/ad-report-template-for-clients/',
  kind: 'article',
  datePublished: '2026-12-17',
  dateModified: '2026-12-17',
  reviewed: '2026-12-17',
  readMinutes: 6,
  title: 'Facebook & Google Ads Report Template for Clients | CAMO',
  ogTitle: 'Ad report template for clients: what to include and what to leave out',
  description: 'A simple monthly ad report template for Facebook, Instagram, Google and TikTok clients: the sections to include, the figures that matter, and mistakes to avoid.',
  crumb: 'Ad report template for clients',
  teaser: 'The sections, the figures that matter, and the mistakes to avoid.',
  breadcrumbs: [{ name: 'Learn', path: '/learn/' }],
  eyebrow: 'Client work',
  h1: 'Ad report template for clients: what to include',
  about: 'Advertising performance reports for clients',
  sources: [
    { title: 'About attribution models — Google Ads Help', url: 'https://support.google.com/google-ads/answer/6259715' },
    { title: 'About the attribution setting — Meta Business Help Center', url: 'https://www.facebook.com/business/help/460276478298895' },
  ],
  body: `
<div class="sp-tldr"><strong>Short answer</strong><p>A good monthly ad report for a client fits on two pages: a three-sentence summary, the key figures against last month, spend per platform, the best and worst campaigns, what you changed, and what you’ll do next. Keep each platform’s conversions separate, because platforms count conversions in different ways and often claim the same sale.</p></div>

<h2>The template</h2>
<p>Use these sections, in this order, every month:</p>
<div class="sp-table-wrap"><table class="sp-table">
  <thead><tr><th scope="col">Section</th><th scope="col">What goes in it</th></tr></thead>
  <tbody>
    <tr><th scope="row">1. Summary</th><td>Three sentences: how the month went, the main reason, and the plan for next month.</td></tr>
    <tr><th scope="row">2. Key figures</th><td>Spend, results (sales, leads or bookings), cost per result and, if there is revenue, return on ad spend. Each with last month next to it.</td></tr>
    <tr><th scope="row">3. Per platform</th><td>The same figures for Google, Meta, TikTok and others, each in its own row. Never added up into one conversion total.</td></tr>
    <tr><th scope="row">4. Campaigns</th><td>The top three and bottom three campaigns, with spend and cost per result.</td></tr>
    <tr><th scope="row">5. What we changed</th><td>New ads, paused ads, budget moves and why.</td></tr>
    <tr><th scope="row">6. Next month</th><td>Two or three concrete plans, and anything you need from the client.</td></tr>
  </tbody>
</table></div>

<h2>Which figures matter</h2>
<p>Lead with what the client cares about: results and what they cost. Clicks, impressions and click-through rate help explain <em>why</em>, so put them lower, or leave them out. A client who sells shoes wants to know how many pairs the ads sold and at what cost, not the CPM.</p>

<h2>Mistakes that cost trust</h2>
<ul>
  <li><strong>Adding up conversions across platforms.</strong> <a href="https://support.google.com/google-ads/answer/6259715" rel="noopener">Google</a> and <a href="https://www.facebook.com/business/help/460276478298895" rel="noopener">Meta</a> each use their own attribution, so one sale can show up in both. Show them separately and use the client’s own sales data for the total.</li>
  <li><strong>Mixing currencies.</strong> If accounts run in different currencies, report them separately.</li>
  <li><strong>Hiding a bad month.</strong> Say what went wrong and what you’re changing. Clients forgive results, not surprises.</li>
  <li><strong>Showing 0 for missing data.</strong> If a platform doesn’t report a figure, say “not reported”, not 0.</li>
  <li><strong>A new layout every month.</strong> The same layout lets the client compare months at a glance.</li>
</ul>

<h2>How often to report</h2>
<p>Monthly works for most small clients, with a short message in between when something important happens. Weekly reports for small budgets mostly show noise.</p>

<h2>Making the report in CAMO</h2>
<p>In CAMO every client has a <a href="/ad-management-software-for-agencies/">separate workspace</a>, and each workspace has a PDF report you can download for last month, this month, or the last 7, 30 or 90 days, in six languages. It follows the rules above: figures come straight from the ad platforms, currencies are never mixed, missing figures stay missing, and periods end yesterday. Add your summary and plans in your own words when you send it.</p>`,
  faq: [
    ['What should a Facebook ads report include?', '<p>Spend, results (purchases, leads or bookings), cost per result and, with revenue, return on ad spend, each against the previous period. Add the best and worst ads, what you changed, and the plan for next month.</p>'],
    ['Should I report Google and Meta conversions together?', '<p>No. Each platform counts conversions with its own attribution rules, and both can claim the same sale. Report them side by side and use the client’s own sales data for the total.</p>'],
    ['How long should a client ad report be?', '<p>For most small clients, one or two pages. Put the summary and key figures first; details can follow for clients who want them.</p>'],
  ],
  related: ['/ad-management-software-for-agencies/', '/learn/how-to-run-ads-for-clients/', '/learn/how-to-manage-multiple-ad-accounts/', '/learn/google-ads-vs-meta-ads/'],
  cta: { title: 'A PDF report for every client', text: 'Each client workspace has its own report, read live from the ad platforms. New customers can try CAMO for 14 days for €1.', label: 'Try 14 days for €1' },
};
