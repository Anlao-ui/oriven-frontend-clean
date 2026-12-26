// ════════════════════════════════════════════════════════════════
// CAMO FAQ: ONE source for the homepage FAQ and the /faq page.
//
//   core      shown on the homepage (#faq) AND on /faq, in this order
//   pageOnly  added below the core questions on /faq only
//
// Answers are HTML (links allowed) and must describe the product as it is
// today: the six sections (Overview, Campaigns, Creative Studio, Analytics,
// Research, Autopilot — the app's sidebar, js/appNav.js), plans from js/plans.js / tools/seo/facts.js,
// and the assistant: CAMO, the same for every account (nothing to choose).
// After editing: node tools/seo/faq-sync.js, then the prerender
// (node tools/seo/prerender.js). `node tools/seo/faq-sync.js --check`
// exits 1 when index.html is out of sync with this file.
// ════════════════════════════════════════════════════════════════
const F = require('./facts');
const plan = (id) => F.plans.find((p) => p.id === id);
const M = plan('monthly'), A = plan('annual'), C = F.costs;
const n = (x) => x.toLocaleString('en-US');
// Monthly's €1 first 14 days (js/plans.js ORIVEN_INTRO_OFFER): named only while it is switched on.
const INTRO = require('../../js/plans.js').orvIntroOffer();
const core = [
  ['What is CAMO?', 'CAMO is one connected workspace for your advertising, in six sections: Overview for your dashboard, AI plans and tasks, and what needs your attention; Campaigns to check and launch campaigns and try budgets first; Creative Studio to make and test ads; Analytics to follow results across your platforms; Research for audience and competitive research; and Autopilot for schedules and rules that act within your limits.'],
  ['Who is CAMO for?', 'Freelance ad specialists and small agencies who run ads for several clients. Each client gets a separate workspace, and you switch between them from one account. If you only advertise your own business, CAMO works for that too: you start with one workspace and never need a second.'],
  ['How does CAMO keep my clients apart?', 'Each client has a separate workspace with its own ad accounts, campaigns, brand, research and automations. What you do in one workspace doesn’t show up in another. You can create up to 50 workspaces, and archive the ones you no longer need.'],
  ['Do I pay extra for each client?', 'No. There is no charge per client or per workspace. All your workspaces use the credits of your one plan, so more clients means the same balance is shared between more work. CAMO doesn’t split the balance or the bill per client. You can download a PDF report for each client, with a small CAMO line at the bottom. There is no separate client portal.'],
  ['How does the marketing plan work?', 'During setup you answer questions about your business, audience, offer, goals, budget and time. CAMO then writes a short first version of your plan for free, so you can see what it makes of your business, with what it assumed and what is still missing listed separately. After you choose a plan, it writes your full marketing plan for that period: priorities, the ad platforms that fit your budget and time, and weekly tasks that open the tool each one is done in. It works only from your answers (and your website, if you add it) and never invents competitors or figures.'],
  ['What is the CAMO assistant?', 'CAMO, the chameleon from our logo, is the AI assistant in your workspace. Every account has it. It knows your business profile and helps across the whole platform: research, ads, launching, your numbers and automations. <a href="/#agents">Meet CAMO</a>.'],
  ['Do I have to choose an assistant?', 'No. There is one assistant, CAMO, and it is always there in every section of the app. Open it with the CAMO button and ask it anything, or hand it the work.'],
  ['Do I need marketing experience?', 'No. You start from your business profile, and each section guides you through its part: researching your market, making ads, launching campaigns and following the results. Experienced advertisers keep full manual control over every campaign.'],
  ['Which advertising platforms are supported?', 'Google Ads, Meta Ads (Facebook and Instagram), TikTok Ads, Pinterest Ads, Snapchat Ads and ChatGPT Ads. Every integration uses OAuth: you never share your passwords with CAMO, and we never store your credentials.'],
  ['Can CAMO launch campaigns automatically?', 'Only the way you set it up. Campaigns you publish from Campaign Studio are created paused, so you decide when they start. Autopilot acts only on schedules and rules you explicitly switch on, and each rule either notifies you, asks for your approval or acts within the limits you set.'],
  ['Is there a free plan?', `No. CAMO is paid-only, so there is no free plan and no free credits. You can look around the whole product first in the <a href="/demo">live demo</a>, with sample data and without an account. ${INTRO ? `New customers can try CAMO for 14 days for ${INTRO.priceLabel} on Monthly; after that it’s ${F.euro(M.price)} a month until you cancel. Cancel before the 14 days end and you aren’t charged again` : `Monthly is ${F.euro(M.price)} a month and you can cancel any time`}. <a href="/pricing">See the plans</a>.`],
  ['What if CAMO isn’t right for me?', `On Monthly, cancel in Settings → Plan any time${INTRO ? `, also during your first 14 days for ${INTRO.priceLabel}` : ''}: you keep access until the end of what you paid for and aren’t charged again. Annual comes with a 14-day money-back guarantee: email <a href="mailto:support@joincamo.com">support@joincamo.com</a> within 14 days of buying it and you get the full amount back, provided no more than 20% of its credits have been used. The details are in the <a href="/refund-policy">Refund Policy</a>.`],
  ['What are credits?', `Credits are the usage balance that comes with your plan. A complete image ad uses ${C.imageAd} credits (draft plus image), a video ad ${C.videoAd}, a Research report ${C.researchRun} and a CAMO Chat message ${C.chatMessage}. They’re spent from one pool across every usage-based feature, and unused credits expire when your access ends.`],
  ['How does CAMO handle my business data?', 'Business profiles, research and campaigns are stored in the workspace they belong to and used to fit the ads and recommendations to that business. Ad platforms connect over OAuth, so CAMO never sees your passwords. Advertising cookies load only with your consent. Read the <a href="/privacy">Privacy Policy</a> for details.'],
];

const pageOnly = [
  ['What’s the difference between the plans?', `Only how you pay. Monthly is ${F.euro(M.price)} a month with ${M.credits} each month and renews until you cancel${INTRO ? `; its first 14 days cost ${INTRO.priceLabel}` : ''}. Annual is one payment of ${F.euro(A.price)} for twelve months with ${A.credits}, added in monthly parts, and works out cheaper per month. Everything else is the same in both: all six sections (Overview, Campaigns, Creative Studio, Analytics, Research and Autopilot), CAMO Chat, in-app notifications and Priority Support. <a href="/pricing">Compare the plans</a>.`],
  ['Does my plan renew automatically?', 'Monthly does: it renews each month until you cancel in Settings → Plan, and cancelling takes effect at the end of the month you paid for. Annual doesn’t: you pay once for twelve months, and nothing is charged when it ends. Your work stays in your account either way.'],
  ['How many ads can I create?', `It depends on your plan and how you split your credits. Monthly’s ${M.credits} are enough for roughly ${Math.floor(M.creditCount / C.imageAd)} image ads or ${Math.floor(M.creditCount / C.videoAd)} video ads if used entirely on one type, fewer if you also use Research or CAMO Chat. There’s no separate ad limit beyond your credit balance.`],
  ['What is the Overview section?', 'Overview is where you start. Its Dashboard shows what is happening in your advertising and what is next, AI Plans & Tasks turns a plan built around your business into phases and tasks, and Needs Attention lists what needs you, from ad accounts and tracking to campaigns and automations.'],
  ['How does Research work?', 'Research helps you understand your market, competitors and customers before you advertise: market, competitor, audience or opportunity research, each with its own report. It reads real pages and shows which findings were checked against a source, so you know what’s established and what’s an idea to test. Reports are saved to your library. Included in every plan.'],
  ['What is Autopilot?', 'Autopilot lets you schedule your published campaigns, like switching them on during business hours, and set rules like “if CPA is above €25 over 7 days, lower the budget by 15%”. Each rule either notifies you, asks for your approval or acts within the limits you set, and Automation History shows what each one did. Nothing acts without a schedule or rule you switched on. Included in every plan.'],
  ['Can I connect my existing ad accounts?', 'Yes. Connect your existing Google Ads, Meta Ads, TikTok Ads, Pinterest Ads, Snapchat Ads or ChatGPT Ads accounts and see the campaigns already running on them in Analytics. You don’t need to start from scratch.'],
  ['What does connecting an ad account do?', 'Connecting an account (over OAuth, so CAMO never sees your password) lets CAMO read campaign, spend and performance data from that platform and publish the campaigns you create back to it, from one workspace instead of switching between platforms.'],
  ['Is CAMO replacing Google, Meta, TikTok, Pinterest, Snapchat or ChatGPT?', 'No. Your campaigns still run on each platform’s own ad system. CAMO connects to your existing accounts and brings research, creative, launch, campaign follow-up and automation into one workspace on top of them.'],
  ['What happens if something needs manual setup on the platform’s side?', 'Some platform-side steps, like a platform’s own account verification or ad-account creation, happen on that platform. CAMO shows you what’s needed rather than claiming to do it for you.'],
];

module.exports = { core, pageOnly, all: core.concat(pageOnly) };
