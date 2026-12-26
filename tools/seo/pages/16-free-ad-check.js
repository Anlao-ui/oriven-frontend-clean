// Free tool — intent: "free ad check" / "is my website ready for ads" /
// "free ad copy ideas from my website" / "facebook ad idea generator free".
// The check itself runs on the backend (oriven-backend services/adCheck.js,
// POST /api/public/ad-check): one public page is read, five findings with
// word-for-word evidence, a starting platform and three ad concepts. No
// account, nothing stored, 3 checks per network per day. Interaction lives
// in js/ad-check.js (results rendered as text, never as HTML); styles in
// css/ad-check.css.
module.exports = {
  path: '/free-ad-check/',
  kind: 'commercial',
  lastmod: '2026-12-22',
  title: 'Free Website Check Before You Run Ads | CAMO',
  ogTitle: 'Free Ad Check: is your website ready for ads?',
  description: 'Enter your website and get a free ad readiness score, the ad platform to start on and three ad ideas written from your own page. No account needed.',
  crumb: 'Free Ad Check',
  teaser: 'Enter your website: a readiness score, where to advertise first and three ad ideas from your own page.',
  eyebrow: 'Free tool',
  h1: 'Is your website ready for ads?',
  lede: 'Enter your website. In about half a minute CAMO reads the page, checks the five things every ad needs, tells you which platform to start on and writes three ad ideas from your own words. Free, and no account needed.',
  heroHtml: `<form class="ac-form" id="acForm" novalidate>
         <label class="ac-label" for="acUrl">Your website</label>
         <div class="ac-row">
           <input class="ac-input" id="acUrl" name="url" type="text" inputmode="url" autocomplete="url" spellcheck="false" placeholder="yourshop.com" maxlength="300" required>
           <button class="sp-btn sp-btn-primary ac-submit" id="acSubmit" type="submit" data-cta="ad_check_submit">Check my website &rarr;</button>
         </div>
         <p class="ac-error" id="acError" role="alert" hidden></p>
       </form>`,
  heroNote: 'Free, up to 3 checks a day. We read only the public page you enter and store nothing. <a href="#how-h">How it works</a>',
  styles: ['/css/ad-check.css'],
  scripts: ['/js/ad-check.js'],
  cta: { title: 'Turn the ideas into real ads', text: 'In CAMO you research your market, create image and video ads, and launch them on Google, Meta, TikTok, Pinterest, Snapchat and ChatGPT from one workspace. New customers can try it for 14 days for €1, then €29 a month; cancel any time.', label: 'Try 14 days for €1' },
  ctaSecondary: ['/demo', 'See the live demo'],
  body: `
<section class="ac-results" id="acResults" aria-live="polite" hidden></section>

<section class="sp-section" aria-labelledby="what-h"><div class="sp-wrap">
  <h2 id="what-h">What the check looks at</h2>
  <p>An ad sends people to your website. If the page doesn’t make these five things obvious, you pay for clicks that don’t turn into customers, on any platform.</p>
  <div class="sp-grid">
    <div class="sp-card"><span class="sp-tag">1</span><h3>A clear offer</h3><p>Can a stranger tell within seconds what you sell?</p></div>
    <div class="sp-card"><span class="sp-tag">2</span><h3>A clear audience</h3><p>Is it obvious who it is for, so the right people recognise themselves?</p></div>
    <div class="sp-card"><span class="sp-tag">3</span><h3>Proof people trust</h3><p>Reviews, ratings, customer names or numbers that make a first-time visitor believe you.</p></div>
    <div class="sp-card"><span class="sp-tag">4</span><h3>A clear next step</h3><p>One obvious action: buy, book, order or get in touch.</p></div>
    <div class="sp-card"><span class="sp-tag">5</span><h3>A reason to choose you</h3><p>Something concrete that sets you apart from the alternatives.</p></div>
    <div class="sp-card"><span class="sp-tag">Score</span><h3>Your readiness score</h3><p>Each point counts 20 when it is clear, 10 when it could be stronger and 0 when it is missing, so 100 means all five are clear.</p></div>
  </div>
</div></section>

<section class="sp-section" aria-labelledby="how-h"><div class="sp-wrap">
  <h2 id="how-h">How it works</h2>
  <ol class="ac-steps">
    <li><strong>We read the page you enter.</strong> Only that one public page, the way a visitor sees its text. Nothing is stored.</li>
    <li><strong>CAMO’s AI checks it.</strong> Every finding marked clear quotes your page word for word, so you can see what it is based on. Quotes that can’t be found on the page are removed.</li>
    <li><strong>You get three ad ideas.</strong> Written in your website’s language, from facts on your page. They are first ideas: check every claim before you use one.</li>
  </ol>
</div></section>`,
  faq: [
    ['Is the Ad Check really free?', '<p>Yes. There is no account, no payment and no email address needed. You can run up to 3 checks a day.</p>'],
    ['What do you do with my website?', '<p>CAMO reads the text of the one public page you enter, once, to write your result. Nothing about the page or the result is saved to an account or database. A result is kept in memory for up to 24 hours so asking again gives the same answer instantly.</p>'],
    ['Why does it only look at one page?', '<p>Your ad sends people to one page, usually your homepage or a product page, so that is the page that has to do the work. To check another page, enter its address.</p>'],
    ['Can I use the ad ideas as they are?', '<p>Use them as a starting point. They are written from your page, but AI can make mistakes: check every claim, price and promise before an ad goes live, and follow each platform’s advertising rules.</p>'],
    ['It says my website couldn’t be read. Why?', '<p>Some websites block automated visits, show a bot check, or build all their text with JavaScript. Try a different page of your site, such as a product or service page.</p>'],
    ['What does CAMO do beyond this check?', '<p>CAMO is one workspace for paid advertising: research your market, create image and video ads, launch campaigns on Google, Meta, TikTok, Pinterest, Snapchat and ChatGPT, and follow and automate the results. New customers can try it for 14 days for €1, then €29 a month; cancel any time. See the <a href="/pricing">pricing</a> or the <a href="/demo">live demo</a>.</p>'],
  ],
  related: ['/ad-copy-checker/', '/ai-ad-generator/', '/ai-ad-copy-generator/', '/learn/how-to-create-facebook-and-instagram-ads-with-ai/'],
};
