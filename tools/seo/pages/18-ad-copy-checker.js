// Free tool — intent: "ad copy checker" / "meta ad copy checker" / "facebook
// ad copy checker" / "ad copy tester" (Google autocomplete, 2026-12-18).
// Audience: freelancers and small agencies who write ads for clients.
// Runs entirely in the browser (js/ad-copy-checker.js, no AI, no request);
// rules are tested in tests/ad-copy-checker.test.js. The page only claims
// rules found in the platforms' own docs (sources, read 2026-12-18); writing
// tips are labelled as ours. The tool box carries ph-no-capture so the
// consent-based visitor analytics never records pasted copy.
const PLATFORMS = [['google', 'Google'], ['meta', 'Meta'], ['tiktok', 'TikTok'], ['pinterest', 'Pinterest'], ['snapchat', 'Snapchat']];
module.exports = {
  path: '/ad-copy-checker/',
  kind: 'commercial',
  lastmod: '2026-12-18',
  reviewed: '2026-12-18',
  title: 'Free Ad Copy Checker: Google, Meta & TikTok Ads | CAMO',
  ogTitle: 'Free ad copy checker for Google, Meta, TikTok, Pinterest, Snapchat and ChatGPT',
  description: 'Paste your ad copy and see what is too long, what breaks a platform rule and what could be stronger. For Google, Meta, TikTok, Pinterest, Snapchat and ChatGPT.',
  crumb: 'Ad Copy Checker',
  teaser: 'Paste your copy: limits, platform rules and weak spots, checked as you type.',
  eyebrow: 'Free tool',
  h1: 'Ad copy checker',
  lede: 'Paste your ad copy and see right away what is too long, what breaks a platform rule and what could be stronger. Free, without an account.',
  styles: ['/css/ad-copy-checker.css'],
  scripts: ['/js/ad-copy-checker.js'],
  heroHtml: `<div class="cc-tool ph-no-capture" id="ccTool">
         <fieldset class="cc-platforms"><legend>Ad platform</legend>
           ${PLATFORMS.map(([v, n], i) => `<label><input type="radio" name="ccPlatform" value="${v}"${i ? '' : ' checked'}><span>${n}</span></label>`).join('\n           ')}
         </fieldset>
         <div class="cc-cols">
           <div class="cc-in">
             <div id="ccFields"><noscript><p>This tool needs JavaScript. The limits and rules it uses are listed below.</p></noscript></div>
             <div class="cc-actions"><button class="cc-link" type="button" id="ccExample">Try an example</button><button class="cc-link" type="button" id="ccClear">Clear</button></div>
           </div>
           <div class="cc-out"><div id="ccResult"></div><button class="cc-link" type="button" id="ccCopy" hidden>Copy result</button></div>
         </div>
         <p class="cc-live" id="ccLive" role="status"></p>
       </div>`,
  heroNote: 'Your text stays in your browser: nothing you type is sent or stored. The writing tips are made for English copy.',
  cta: { title: 'Write the next ad in CAMO', text: 'CAMO writes ad copy for each platform, creates the image or video and launches the campaign when you say so. Every client gets a separate workspace. New customers can try it for 14 days for €1, then €29 a month; cancel any time.', label: 'Try 14 days for €1' },
  ctaSecondary: ['/demo', 'See the live demo'],
  sources: [
    { title: 'About responsive search ads — Google Ads Help', url: 'https://support.google.com/google-ads/answer/7684791' },
    { title: 'Editorial policy — Google Advertising Policies Help', url: 'https://support.google.com/adspolicy/answer/6021546' },
    { title: 'Punctuation and symbols — Google Advertising Policies Help', url: 'https://support.google.com/adspolicy/answer/14847994' },
    { title: 'Capitalization — Google Advertising Policies Help', url: 'https://support.google.com/adspolicy/answer/14848295' },
    { title: 'Facebook Feed image ad specifications — Meta Ads Guide', url: 'https://www.facebook.com/business/ads-guide/update/image/facebook-feed' },
    { title: 'Privacy violations and personal attributes — Meta Advertising Standards', url: 'https://transparency.meta.com/policies/ad-standards/objectionable-content/privacy-violations-personal-attributes/' },
    { title: 'TikTok Auction In-Feed Ads specifications — TikTok Ads Manager help', url: 'https://ads.tiktok.com/help/article/video-ads-specifications' },
    { title: 'Review ad specs — Pinterest Business help', url: 'https://help.pinterest.com/en/business/article/pinterest-product-specs' },
    { title: 'Creatives — Snapchat Marketing API', url: 'https://developers.snap.com/marketing-api/Ads-API/creatives' },
  ],
  body: `
<section class="sp-section" aria-labelledby="what-h"><div class="sp-wrap">
  <h2 id="what-h">What the checker looks at</h2>
  <div class="sp-grid">
    <div class="sp-card"><span class="sp-tag">Fix</span><h3>Limits and platform rules</h3><p>Text over a hard limit, or against a rule the platform publishes: emoji in a Google ad, hashtags in a TikTok ad caption, or Meta copy that says something personal about the reader.</p></div>
    <div class="sp-card"><span class="sp-tag">Check</span><h3>Text that gets cut off</h3><p>Copy that is accepted but may not show in full, with the part people do see. Also claims such as “the best” that your landing page should back up.</p></div>
    <div class="sp-card"><span class="sp-tag">Tip</span><h3>Copy that could be stronger</h3><p>No next step, no number, or a phrase any competitor could use. These are our writing suggestions, not platform rules.</p></div>
  </div>
</div></section>

<section class="sp-section" aria-labelledby="rules-h"><div class="sp-wrap">
  <h2 id="rules-h">The limits and rules per platform</h2>
  <div class="sp-table-wrap"><table class="sp-table">
    <thead><tr><th scope="col">Platform</th><th scope="col">Length</th><th scope="col">Rules we check</th></tr></thead>
    <tbody>
      <tr><th scope="row">Google Ads</th><td>Headline 30, description 90. At least 3 headlines and 2 descriptions.</td><td>No emoji, phone numbers, capitals for emphasis, repeated punctuation, decorative symbols or needless repetition.</td></tr>
      <tr><th scope="row">Meta</th><td>Recommended for Feed image ads: primary text 50 to 150, headline 27.</td><td>No text that states or implies a personal attribute, such as “Are you overweight?”.</td></tr>
      <tr><th scope="row">TikTok</th><td>Display name 20. Captions show in up to 4 lines.</td><td>No links, @ mentions or hashtags in the caption of a non-Spark ad.</td></tr>
      <tr><th scope="row">Pinterest</th><td>Title 100, of which the first 40 may show in feeds. Description 800.</td><td>Length only.</td></tr>
      <tr><th scope="row">Snapchat</th><td>Headline 34, brand name 32.</td><td>Length only.</td></tr>
    </tbody>
  </table></div>
  <p>For callouts, sitelinks and the details behind each number, see <a href="/learn/ad-character-limits/">ad character limits</a>.</p>
</div></section>

<section class="sp-section" aria-labelledby="client-h"><div class="sp-wrap">
  <h2 id="client-h">Use it before you send copy to a client</h2>
  <p>Run each ad through the checker before it goes out for approval, so a client doesn’t approve a headline the platform then rejects. <strong>Copy result</strong> gives you the copy, the character counts and the remarks as plain text, ready for an email or a document.</p>
  <p>If you run ads for several clients, our guide to <a href="/learn/how-to-run-ads-for-clients/">running ads for clients</a> covers the rest of the process, from access to the monthly report.</p>
</div></section>`,
  faq: [
    ['Is the ad copy checker free?', '<p>Yes. There is no account, no email address and no limit on how often you use it.</p>'],
    ['Do you store my ad copy?', '<p>No. The check runs in your browser. The text you type isn’t sent to CAMO or anyone else, and it is gone when you close the page.</p>'],
    ['If nothing is flagged, will my ad be approved?', '<p>Not necessarily. The checker covers text limits and a set of common text rules. Platforms also review your image or video, landing page, product category and account, and they make the final decision.</p>'],
    ['Does it use AI?', '<p>No. It uses fixed rules, so the same text always gives the same result. That also means it can miss context: a brand name in capitals, for example, may be flagged while the platform allows it.</p>'],
    ['How do I check Facebook and Instagram ad copy?', '<p>Choose Meta and paste your primary text and headline. You see whether they fit Meta’s recommended length for Feed image ads, where the text may be cut off and whether it points at a personal attribute.</p>'],
  ],
  related: ['/learn/ad-character-limits/', '/ai-ad-copy-generator/', '/learn/how-to-test-ad-creatives/', '/learn/how-to-run-ads-for-clients/', '/free-ad-check/', '/ad-management-software-for-agencies/'],
  relatedTitle: 'Related',
};
