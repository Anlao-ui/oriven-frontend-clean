/* ════════════════════════════════════════════════════════════════
   Builds the social share image assets/og/camo-og.png (1200 × 630), used as
   og:image and twitter:image on every public page.

   The logo is the official one (assets/camo/camo-symbol-large.png, made by
   tools/make-logo-assets.py from assets/camo/camo-logo-master.png), placed
   as an image: never redrawn, recoloured or stretched. Fonts are the site's
   own (Geist, Geist Mono).

   NEEDS: playwright (node_modules), Chromium (CHROME_PATH, or Playwright's
          own), network access to fonts.googleapis.com / fonts.gstatic.com.
   RUN:   node tools/make-og-image.js
   ════════════════════════════════════════════════════════════════ */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'assets', 'og', 'camo-og.png');
const logo = 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'assets', 'camo', 'camo-symbol-large.png')).toString('base64');

const HTML = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@500;700&family=Geist+Mono:wght@500&display=block" rel="stylesheet">
<style>
  * { margin: 0; box-sizing: border-box; }
  body { width: 1200px; height: 630px; overflow: hidden; position: relative; background: #FCFBFE; font-family: 'Geist', sans-serif; color: #171725; }
  .glow { position: absolute; right: -170px; top: -10px; width: 760px; height: 640px; border-radius: 50%;
          background: radial-gradient(circle at 50% 45%, rgba(112, 65, 200, .13), rgba(38, 155, 98, .07) 45%, transparent 68%); }
  .brand { position: absolute; left: 80px; top: 82px; display: flex; align-items: center; gap: 14px; }
  .brand img { width: 55px; height: 50px; object-fit: contain; display: block; }
  .brand span { font-weight: 700; font-size: 30px; letter-spacing: .01em; }
  .eyebrow { position: absolute; left: 80px; top: 234px; display: flex; align-items: center; gap: 14px;
             font-family: 'Geist Mono', monospace; font-weight: 500; font-size: 19px; letter-spacing: .24em; color: #1F7F50; }
  .eyebrow::before { content: ""; width: 10px; height: 10px; background: #269B62; transform: rotate(45deg); }
  h1 { position: absolute; left: 78px; top: 276px; font-weight: 700; font-size: 76px; line-height: 1.04; letter-spacing: -.035em; }
  h1 em { font-style: normal; color: #7041C8; display: block; }
  .chips { position: absolute; left: 80px; top: 514px; display: flex; gap: 13px; }
  .chips span { padding: 13px 20px; border: 1px solid #E6E3EE; border-radius: 999px; background: #fff; font-weight: 500; font-size: 19px; color: #4A4858; }
  .mark { position: absolute; right: 92px; top: 150px; width: 264px; height: 240px; object-fit: contain; }
</style></head><body>
  <div class="glow"></div>
  <div class="brand"><img src="${logo}" alt=""><span>CAMO</span></div>
  <p class="eyebrow">ADAPT. ANALYZE. PERFORM.</p>
  <h1>All your advertising.<em>One workspace.</em></h1>
  <div class="chips"><span>Google Ads</span><span>Meta Ads</span><span>TikTok Ads</span><span>Pinterest Ads</span><span>Snapchat Ads</span></div>
  <img class="mark" src="${logo}" alt="">
</body></html>`;

(async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(HTML, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const ok = await page.evaluate(() => document.fonts.check('700 76px Geist') && document.fonts.check('500 19px "Geist Mono"'));
  if (!ok) throw new Error('fonts did not load (network?)');
  await page.screenshot({ path: OUT, type: 'png' });
  await browser.close();
  console.log('assets/og/camo-og.png 1200x630 (' + Math.round(fs.statSync(OUT).size / 1024) + ' KB)');
})().catch((e) => { console.error(e); process.exit(1); });
