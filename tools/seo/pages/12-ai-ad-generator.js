// Commercial page — intent: "AI ad generator" / "AI ad maker" / "AI ad
// creator" (people looking for a tool to make ads, ready to buy). Facts:
// Creative Studio (tools/seo/product-pages.js 'product-create'), credit
// costs from js/plans.js via facts.js, platform scope from the product pages
// (/product/*). Meta publishing is image ads; video goes to TikTok and
// Snapchat. Keyword map 2026-12: this page owns "AI ad generator"; /create is
// the product tour of Creative Studio.
const F = require('../facts');
const C = F.costs;
const M = F.monthly;
module.exports = {
  path: '/ai-ad-generator/',
  kind: 'commercial',
  lastmod: '2026-12-10',
  title: 'AI Ad Generator: Make Ready-to-Launch Ads | CAMO',
  ogTitle: 'AI ad generator: from product to ready-to-launch ad',
  description: 'An AI ad generator and ad maker for small teams: turn a short brief into ad copy, images or video, check it against each platform’s rules and launch it.',
  crumb: 'AI ad generator',
  teaser: 'Turn a short brief into ad copy, images or video, then launch it on five ad platforms.',
  eyebrow: 'AI ad generator',
  h1: 'The AI ad generator that also launches your ads',
  lede: 'Describe your product in a few answers. CAMO writes the ad copy in your brand voice, makes the image or video, checks everything against the platform’s rules and sends the finished ad to Google, Meta, TikTok, Pinterest, Snapchat or ChatGPT, created paused until you switch it on.',
  secondary: { href: '/create', label: 'Tour Creative Studio' },
  heroNote: 'Every plan includes the AI ad generator, from ' + F.fromPrice + ' for your first 14 days.',
  body: `
<section class="sp-section" aria-labelledby="tldr-h"><div class="sp-wrap">
  <h2 id="tldr-h">In short</h2>
  <ul>
    <li><strong>What it makes:</strong> ad copy, AI images and short video ads, sized and written for the platform you choose.</li>
    <li><strong>Where they go:</strong> straight into a campaign on Google Ads, Meta Ads (Facebook and Instagram), TikTok Ads, Pinterest Ads, Snapchat Ads or ChatGPT Ads, created paused.</li>
    <li><strong>What it costs:</strong> a complete image ad uses ${C.imageAd} credits and a video ad ${C.videoAd}. Monthly (${F.euro(M.price)} a month) includes ${M.credits} a month: room for up to ${Math.floor(M.creditCount / C.imageAd)} complete image ads.</li>
    <li><strong>Start for ${F.fromPrice}:</strong> your first 14 days on Monthly, then ${F.monthlyPrice} a month. Cancel any time, or pay ${F.annualPrice} once for a year.</li>
  </ul>
</div></section>

<section class="sp-section" aria-labelledby="why-h"><div class="sp-wrap">
  <h2 id="why-h">Why most AI ad makers stop halfway</h2>
  <p>Plenty of tools generate a nice-looking ad image. Then the real work starts: rewriting the text to fit a 30-character headline, exporting the file in the right size, opening each ad platform, rebuilding the campaign, the targeting and the tracking by hand. For a small team that is where an afternoon disappears.</p>
  <p>CAMO is built around the whole job. The same brief that produces the creative also produces the campaign structure, and the ad is checked against what the platform accepts before you save it. When you are happy, it is published through the platform’s official API instead of being downloaded and re-uploaded.</p>
</div></section>

<section class="sp-section" aria-labelledby="what-h"><div class="sp-wrap">
  <h2 id="what-h">What the AI ad generator makes</h2>
  <div class="sp-grid">
    <div class="sp-card"><span class="sp-tag">Copy</span><h3>Ad copy in your brand voice</h3><p>Headlines, primary text, descriptions and calls to action, written from your business profile and website so they sound like you, and kept within each platform’s character limits.</p></div>
    <div class="sp-card"><span class="sp-tag">Images</span><h3>AI image ads</h3><p>An image made for the ad and the format you picked. A complete image ad (copy plus image) uses ${C.imageAd} credits.</p></div>
    <div class="sp-card"><span class="sp-tag">Video</span><h3>Short video ads</h3><p>Vertical video for TikTok and Snapchat, with a hook and ad text. A complete video ad uses ${C.videoAd} credits. See the <a href="/ai-video-ad-maker/">AI video ad maker</a>.</p></div>
    <div class="sp-card"><span class="sp-tag">Structure</span><h3>The campaign around the ad</h3><p>Ad sets or ad groups, countries, ages, budget and, on Google Ads, keywords: everything the platform needs before the ad can run.</p></div>
    <div class="sp-card"><span class="sp-tag">Testing</span><h3>Versions to compare</h3><p>Creative Testing varies headlines, hooks, descriptions and calls to action so you can put two versions side by side before you spend.</p></div>
    <div class="sp-card"><span class="sp-tag">Library</span><h3>Everything kept in one place</h3><p>My Creatives stores every image, video and line of copy you made, marked as AI-made or uploaded, ready to reuse, download or copy.</p></div>
  </div>
</div></section>

<section class="sp-section" aria-labelledby="how-h"><div class="sp-wrap">
  <h2 id="how-h">How it works</h2>
  <ol class="sp-steps">
    <li><div><h3>Add your business once</h3><p>Your website and a few answers about what you sell and who buys it become the context every ad is written from.</p></div></li>
    <li><div><h3>Answer a few questions</h3><p>Pick the product, the platform, the goal and the format (image or video). Options a platform doesn’t support are shown disabled, with the reason.</p></div></li>
    <li><div><h3>Let the AI make the ad</h3><p>CAMO writes the copy and makes the image or video. Change anything you like, or switch to manual mode without losing your work.</p></div></li>
    <li><div><h3>Check and launch</h3><p>Campaign Studio checks the ad against what the platform needs. Launch it and it is created in your own ad account, paused, until you switch it on.</p></div></li>
    <li><div><h3>Follow the results</h3><p>Spend, clicks, conversions and return for every platform in one view, so you know which ads to make more of.</p></div></li>
  </ol>
</div></section>

<section class="sp-section" aria-labelledby="plat-h"><div class="sp-wrap">
  <h2 id="plat-h">What it makes for each platform</h2>
  <div class="sp-table-wrap"><table class="sp-table">
    <thead><tr><th scope="col">Platform</th><th scope="col">What CAMO creates</th><th scope="col">Learn more</th></tr></thead>
    <tbody>
      <tr><th scope="row">Google Ads</th><td>Search, Performance Max and Demand Gen campaigns: keywords, responsive search ads (headlines up to 30 characters, descriptions up to 90) and assets</td><td><a href="/product/google-ads">Google Ads generator</a></td></tr>
      <tr><th scope="row">Meta Ads</th><td>Facebook and Instagram image ads with ad sets, placements and your Meta Pixel</td><td><a href="/product/meta-ads">Facebook &amp; Instagram ad generator</a></td></tr>
      <tr><th scope="row">TikTok Ads</th><td>Vertical video ads with a hook and ad text up to 100 characters, for traffic and awareness</td><td><a href="/product/tiktok-ads">TikTok ad maker</a></td></tr>
      <tr><th scope="row">Pinterest Ads</th><td>Pins with a title, description and alt text, campaigns and country targeting</td><td><a href="/product/pinterest-ads">Pinterest ad generator</a></td></tr>
      <tr><th scope="row">Snapchat Ads</th><td>Full-screen image and video Snap Ads with a swipe-up to your site</td><td><a href="/product/snapchat-ads">Snapchat ad generator</a></td></tr>
    </tbody>
  </table></div>
  <p>Every ad is created paused in your own ad account. Nothing goes live and nothing spends until you switch it on.</p>
</div></section>

<section class="sp-section" aria-labelledby="fit-h"><div class="sp-wrap">
  <h2 id="fit-h">Who it’s for, and who it isn’t</h2>
  <p><strong>A good fit:</strong> small businesses, web shops, freelancers and small marketing teams who run their own ads and want to go from idea to live campaign without a designer, a copywriter and five browser tabs.</p>
  <p><strong>Not the best fit yet:</strong> teams that need video ads on Facebook and Instagram (CAMO publishes image ads to Meta today), keyword-level bid management, or a custom attribution model. Large agencies running hundreds of accounts will want a dedicated enterprise tool. For a broader comparison, see <a href="/learn/best-ai-advertising-tools-for-small-business/">the best AI advertising software for small business</a>.</p>
</div></section>`,
  faq: [
    ['What is an AI ad generator?', '<p>An AI ad generator is software that writes ad copy and creates ad images or videos from a short description of your product. CAMO goes one step further: it also builds the campaign and publishes it to the ad platform, created paused.</p>'],
    ['Which ad platforms does the CAMO AI ad generator support?', '<p>Google Ads, Meta Ads (Facebook and Instagram), TikTok Ads, Pinterest Ads, Snapchat Ads and ChatGPT Ads, all through each platform’s official API. On Meta, CAMO publishes image ads; video ads go to TikTok and Snapchat.</p>'],
    ['How much does it cost to make an ad with AI?', '<p>A complete image ad uses ' + C.imageAd + ' credits and a video ad ' + C.videoAd + '. Credits come with your plan: Monthly costs ' + F.euro(M.price) + ' a month and includes ' + M.credits + ' a month. You can cancel any time.</p>'],
    ['Is there a free AI ad generator plan?', '<p>No. CAMO has no free plan. New customers pay ' + F.fromPrice + ' for their first 14 days on Monthly, with the full product included, then ' + F.monthlyPrice + ' a month until they cancel.</p>'],
    ['Can I edit what the AI makes?', '<p>Yes. Every line of copy and every setting can be changed before you save, and you can switch between AI and manual creation at any point without losing your work.</p>'],
  ],
  related: ['/ai-video-ad-maker/', '/ai-ad-copy-generator/', '/create', '/learn/how-to-create-facebook-and-instagram-ads-with-ai/', '/learn/adcreative-ai-alternatives/', '/free-ad-check/'],
  relatedTitle: 'Related',
  cta: { title: 'Make your first ad with AI today', text: 'The full product, from ' + F.fromPrice + ' for your first 14 days. Cancel any time.', label: 'Get started' },
};
