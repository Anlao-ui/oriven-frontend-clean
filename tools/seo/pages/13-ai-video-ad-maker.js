// Commercial page — intent: "AI video ad maker" / "AI video ad generator" /
// "TikTok video ad generator" / "tiktok ad maker ai" (autocomplete 2026-12-22). Facts: Creative Studio video ads (credit cost
// from js/plans.js), TikTok (vertical video, hook, ad text up to 100
// characters, traffic and awareness) and Snapchat (full-screen image and
// video Snap Ads) from the product pages. Meta publishing is image ads only.
const F = require('../facts');
const C = F.costs;
const M = F.monthly;
module.exports = {
  path: '/ai-video-ad-maker/',
  kind: 'commercial',
  lastmod: '2026-12-22',
  title: 'AI TikTok Ad Maker: Video Ads for TikTok & Snapchat | CAMO',
  ogTitle: 'AI video ad maker for TikTok and Snapchat',
  description: 'AI TikTok ad maker and video ad maker: turn a short brief into a vertical video ad with a hook and ad text, then launch it on TikTok or Snapchat.',
  crumb: 'AI video ad maker',
  teaser: 'Vertical video ads with a hook and ad text, made with AI and launched on TikTok or Snapchat.',
  eyebrow: 'AI video ads',
  h1: 'AI TikTok ad maker, also for Snapchat',
  lede: 'Short vertical video is what works on TikTok and Snapchat, and it is also the format small teams struggle to produce. CAMO makes the video ad from a short brief, writes the hook and the ad text, and creates the campaign on the platform, paused until you switch it on.',
  secondary: { href: '/product/tiktok-ads', label: 'See CAMO for TikTok Ads' },
  heroNote: 'A complete video ad uses ' + C.videoAd + ' credits. Plans from ' + F.fromPrice + ' for your first 14 days.',
  body: `
<section class="sp-section" aria-labelledby="tldr-h"><div class="sp-wrap">
  <h2 id="tldr-h">In short</h2>
  <ul>
    <li><strong>What you get:</strong> a vertical video ad made with AI (or your own video), a hook, ad text and a call to action.</li>
    <li><strong>Where it goes:</strong> TikTok Ads and Snapchat Ads, published through their official APIs, created paused.</li>
    <li><strong>What it costs:</strong> ${C.videoAd} credits for a complete video ad. Monthly includes ${M.credits} a month for ${F.euro(M.price)}.</li>
    <li><strong>Honest limit:</strong> CAMO doesn’t publish video ads to Facebook or Instagram yet; on Meta it publishes image ads.</li>
  </ul>
</div></section>

<section class="sp-section" aria-labelledby="why-h"><div class="sp-wrap">
  <h2 id="why-h">Why video ads are hard for small teams</h2>
  <p>A good short-form ad needs a hook in the first seconds, a clear product moment, text that works with the sound off and a call to action, all in a 9:16 frame. Hiring a creator or an editor for every test is expensive, and doing it yourself in a video app takes hours per version.</p>
  <p>An AI video ad maker removes the blank page. You describe the product and the goal; CAMO produces a first version you can launch, test and improve, so you learn what works before paying for production.</p>
</div></section>

<section class="sp-section" aria-labelledby="what-h"><div class="sp-wrap">
  <h2 id="what-h">What CAMO makes</h2>
  <div class="sp-grid">
    <div class="sp-card"><span class="sp-tag">Video</span><h3>Vertical video, made with AI</h3><p>A short video generated for your product in Create, or a video you upload yourself. It appears in My Creatives once it has finished rendering.</p></div>
    <div class="sp-card"><span class="sp-tag">Hook</span><h3>A hook and ad text</h3><p>Written from your business context. On TikTok the ad text is kept within its 100-character limit.</p></div>
    <div class="sp-card"><span class="sp-tag">TikTok</span><h3>A TikTok campaign</h3><p>Campaign, ad group (countries, age range, language, daily budget and TikTok identity) and ad, for traffic and awareness goals.</p></div>
    <div class="sp-card"><span class="sp-tag">Snapchat</span><h3>Full-screen Snap Ads</h3><p>Image and video Snap Ads with a swipe-up to your site, created through Snapchat’s Marketing API.</p></div>
    <div class="sp-card"><span class="sp-tag">Testing</span><h3>Hooks to compare</h3><p>Creative Testing lets you vary hooks and calls to action and compare versions side by side.</p></div>
    <div class="sp-card"><span class="sp-tag">Results</span><h3>One view of performance</h3><p>Follow spend, clicks and results from TikTok and Snapchat next to your other platforms.</p></div>
  </div>
</div></section>

<section class="sp-section" aria-labelledby="how-h"><div class="sp-wrap">
  <h2 id="how-h">From brief to live video ad</h2>
  <ol class="sp-steps">
    <li><div><h3>Pick the product and the platform</h3><p>Choose TikTok or Snapchat and the video format. CAMO already knows your business from your profile and website.</p></div></li>
    <li><div><h3>Generate the video ad</h3><p>CAMO makes the video and writes the hook and ad text. Adjust the words, or swap in your own footage.</p></div></li>
    <li><div><h3>Set the audience and budget</h3><p>Countries, age range, language and daily budget, checked against what the platform accepts.</p></div></li>
    <li><div><h3>Launch, paused</h3><p>The campaign is created in your own ad account, paused. Switch it on when you are ready.</p></div></li>
  </ol>
</div></section>

<section class="sp-section" aria-labelledby="cmp-h"><div class="sp-wrap">
  <h2 id="cmp-h">AI video ad maker or video editor?</h2>
  <div class="sp-table-wrap"><table class="sp-table">
    <thead><tr><th scope="col"></th><th scope="col">CAMO</th><th scope="col">A video editing app</th></tr></thead>
    <tbody>
      <tr><th scope="row">Makes the video from a brief</th><td class="sp-yes">Yes</td><td>You edit it yourself</td></tr>
      <tr><th scope="row">Writes the hook and ad text</th><td class="sp-yes">Yes</td><td>Usually not</td></tr>
      <tr><th scope="row">Builds and launches the campaign</th><td class="sp-yes">Yes, on TikTok and Snapchat</td><td>No, you upload it by hand</td></tr>
      <tr><th scope="row">Fine creative control, frame by frame</th><td>Limited</td><td class="sp-yes">Yes</td></tr>
    </tbody>
  </table></div>
  <p>Many teams use both: CAMO to produce and test ideas quickly, and an editor for the winners that deserve a polished version. For other AI video tools, see <a href="/learn/predis-ai-alternatives/">our comparison of AI video and image ad generators</a>.</p>
</div></section>`,
  faq: [
    ['What is an AI video ad maker?', '<p>An AI video ad maker creates short video ads from a description of your product: the video, the hook, the ad text and the call to action. CAMO also builds the campaign and publishes it to TikTok or Snapchat, created paused.</p>'],
    ['Can CAMO make video ads for Facebook and Instagram?', '<p>Not yet. On Meta, CAMO publishes image ads. Video ads are published to TikTok and Snapchat. Videos you make are kept in My Creatives, where you can download them.</p>'],
    ['How much does an AI video ad cost in CAMO?', '<p>A complete video ad uses ' + C.videoAd + ' credits. Credits come with your plan: Monthly is ' + F.euro(M.price) + ' a month with ' + M.credits + ' a month, and your first 14 days cost ' + F.fromPrice + '.</p>'],
    ['Can I use my own video instead?', '<p>Yes. You can upload your own video and let CAMO write the hook and ad text and build the campaign around it.</p>'],
  ],
  related: ['/ai-ad-generator/', '/product/tiktok-ads', '/product/snapchat-ads', '/learn/tiktok-ads-for-small-business/', '/learn/predis-ai-alternatives/', '/pricing'],
  relatedTitle: 'Related',
  cta: { title: 'Make your first video ad with AI', text: 'TikTok and Snapchat video ads, from ' + F.fromPrice + ' for your first 14 days.', label: 'Get started' },
};
