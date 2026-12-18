// Commercial page — intent: "ad management software for agencies" /
// "manage ads for multiple clients" / "ads tool for freelancers" (2026-12,
// homepage audience: freelance ad specialists and small agencies).
// Facts: a separate workspace per client, up to 50, sharing the plan's
// credits (index.html, js/workspaces-ui.js); invites up to 10 people per
// workspace as Owner/Editor/Viewer on both plans (js/plans.js
// teamSeats); a PDF report per workspace (oriven-backend
// routes/workspaceReport.js: periods last_month/this_month/last_7/30/90,
// languages en/nl/de/fr/es/pt, no currencies mixed, no AI-made figures).
const F = require('../facts');
module.exports = {
  path: '/ad-management-software-for-agencies/',
  kind: 'commercial',
  lastmod: '2026-12-17',
  title: 'Ad Management Software for Agencies & Freelancers | CAMO',
  ogTitle: 'Run every client’s ads from one place, without paying per client',
  // Keyword map 2026-12: primary "ad management software for agencies";
  // secondary "manage ads for multiple clients", "multi-client ads
  // dashboard", "ads tool for freelancers", "facebook ads tool for agencies".
  description: 'For freelancers and small agencies: a separate workspace per client, Google, Meta, TikTok, Pinterest and Snapchat campaigns, and a PDF report per client. No cost per client.',
  crumb: 'For freelancers and agencies',
  teaser: 'A separate workspace per client, up to 50, with no extra cost per client.',
  eyebrow: 'For freelancers and small agencies',
  h1: 'Run every client’s ads from one place',
  lede: 'Give each client a separate workspace with their own ad accounts, brand and campaigns. Create and launch ads on five platforms, then send each client a PDF report. You don’t pay per client.',
  secondary: { href: '/demo', label: 'Try the live demo' },
  heroNote: 'Up to 50 client workspaces on every plan. They share your plan’s credits.',
  body: `
<section class="sp-section" aria-labelledby="problem-h"><div class="sp-wrap">
  <h2 id="problem-h">The problem with running ads for several clients</h2>
  <p>Every client brings their own Google Ads account, Meta business portfolio and maybe a TikTok or Pinterest account. That means switching logins all day, keeping each client’s brand and offers in your head, and building a report for each of them by hand at the end of the month.</p>
  <p>Many tools solve part of this, but price it per client or per connected account, so every new client makes your software more expensive. CAMO keeps each client separate and lets you add clients without paying more.</p>
</div></section>

<section class="sp-section" aria-labelledby="how-h"><div class="sp-wrap">
  <h2 id="how-h">How CAMO works for client work</h2>
  <div class="sp-grid">
    <div class="sp-card"><span class="sp-tag">Workspaces</span><h3>A separate workspace per client</h3><p>Each client has their own ad accounts, campaigns, brand, research and automations. What you do in one workspace doesn’t show up in another. Switch between clients from one account.</p></div>
    <div class="sp-card"><span class="sp-tag">Pricing</span><h3>No cost per client</h3><p>Create up to 50 workspaces on any plan. They share the credits of your one plan, so a new client doesn’t mean a new bill. Archive a workspace when a client leaves.</p></div>
    <div class="sp-card"><span class="sp-tag">Create</span><h3>Ads in each client’s voice</h3><p>Each workspace keeps its own business and brand context, so the image ads, video ads and copy CAMO makes fit that client, not the last one you worked on.</p></div>
    <div class="sp-card"><span class="sp-tag">Launch</span><h3>Five platforms, one workflow</h3><p>Build campaigns for Google Ads, Meta Ads, TikTok Ads, Pinterest Ads and Snapchat Ads in each platform’s own structure. Campaigns are created paused; you choose when they go live.</p></div>
    <div class="sp-card"><span class="sp-tag">Reports</span><h3>A PDF report per client</h3><p>Download a report of a workspace for last month, this month, or the last 7, 30 or 90 days, in English, Dutch, German, French, Spanish or Portuguese. Figures come straight from the ad platforms.</p></div>
    <div class="sp-card"><span class="sp-tag">Team</span><h3>Invite your team or your client</h3><p>On both plans, invite up to 10 people per workspace as Owner, Editor or Viewer. A Viewer can look but not change anything, which suits a client who wants to follow along.</p></div>
  </div>
</div></section>

<section class="sp-section" aria-labelledby="report-h"><div class="sp-wrap">
  <h2 id="report-h">What’s in the client report</h2>
  <p>The PDF covers every ad account linked to the workspace: a short summary, the key figures, spend per day, a table per ad account and per campaign, and a short note on how to read it. It is built to be honest:</p>
  <ul>
    <li>Accounts in different currencies are never added up; each currency gets its own block.</li>
    <li>A figure a platform doesn’t report is shown as missing, never as 0.</li>
    <li>An account that can’t be read is named in the report, not left out silently.</li>
    <li>Periods end yesterday, so you never report half a day.</li>
  </ul>
  <p>Read more in our guide to <a href="/learn/ad-report-template-for-clients/">building an ad report for clients</a>.</p>
</div></section>

<section class="sp-section" aria-labelledby="fit-h"><div class="sp-wrap">
  <h2 id="fit-h">Is CAMO a good fit?</h2>
  <div class="sp-grid sp-grid-2">
    <div class="sp-card"><h3>A good fit if you…</h3><ul><li>run ads for 2 to 50 clients, alone or with a small team;</li><li>work mostly on Meta, Google, TikTok, Pinterest or Snapchat;</li><li>want to create ads and launch campaigns, not only report on them;</li><li>don’t want your software bill to grow with every client.</li></ul></div>
    <div class="sp-card"><h3>Not the right tool if you…</h3><ul><li>need Microsoft Advertising, LinkedIn Ads or Amazon Ads;</li><li>need white-label reports with your own logo and domain;</li><li>manage hundreds of accounts and need enterprise bid management;</li><li>only want a reporting dashboard for platforms CAMO doesn’t cover.</li></ul></div>
  </div>
  <p>Want to see it first? The <a href="/demo">live demo</a> shows the whole product with sample data, without an account.</p>
</div></section>`,
  faq: [
    ['How many clients can I manage in CAMO?', '<p>Up to 50 workspaces, one per client, on every plan. You can archive the ones you no longer need.</p>'],
    ['Do I pay extra per client or per workspace?', '<p>No. All workspaces share the credits of your one plan. CAMO doesn’t charge per client, per workspace or per connected ad account.</p>'],
    ['Can my client see their own workspace?', '<p>Yes. Invite them as a Viewer: they can look at their workspace but not change anything, and they don’t see your other clients. People you invite need a CAMO account but no plan.</p>'],
    ['Can I send my client a report?', '<p>Yes. Each workspace has a PDF report you can download for a chosen period and language, with figures read live from the connected ad platforms.</p>'],
    ['Whose ad account pays for the ads?', '<p>The client’s own ad accounts, which you connect through each platform’s sign-in. CAMO charges only for its own plan, from ' + F.fromPrice + ' for your first 14 days, then ' + F.monthlyPrice + ' a month; cancel any time.</p>'],
    ['Does CAMO publish campaigns on its own?', '<p>No. Campaigns are created paused, and going live is always your decision. Automations only act within limits you set, and can ask before they do.</p>'],
  ],
  related: ['/learn/how-to-run-ads-for-clients/', '/learn/how-to-manage-multiple-ad-accounts/', '/learn/ad-report-template-for-clients/', '/cross-platform-ad-management/', '/pricing'],
  relatedTitle: 'Related',
  cta: { title: 'Add your first client in minutes', text: 'New customers can try CAMO for 14 days for €1, then €29 a month; cancel any time. Or explore the live demo first.', label: 'Try 14 days for €1' },
};
