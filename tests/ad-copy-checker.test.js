// node tests/ad-copy-checker.test.js — the rules of /ad-copy-checker/.
const C = require('../js/ad-copy-checker.js');
let pass = 0, fail = 0;
const ok = (name, cond, got) => { if (cond) pass++; else { fail++; console.log('FAIL — ' + name, got === undefined ? '' : JSON.stringify(got)); } };
const run = (p, v) => C.check(p, v);
const has = (r, level, re) => r.findings.some((x) => x.level === level && re.test(x.title));
const G = (h, d) => run('google', { headlines: h, descriptions: d || 'Light linen shirts in 12 colours. Shop now.\nFree returns within 30 days. Order today.' });
const H = 'Linen Shirts\nShips in 24 Hours\n';

const clean = G(H + 'Shop 12 Colours');
ok('clean Google ad has nothing to change', clean.findings.length === 0, clean.findings);
ok('30 characters is allowed', G(H + 'a'.repeat(30)).fix === 0);
ok('31 characters is 1 too long', has(G(H + 'a'.repeat(31)), 'fix', /^1 character too long/));
ok('double-width characters count as two', C.len('google', '夏夏') === 4 && C.len('meta', '夏夏') === 2);
ok('{KeyWord:} counts its default text', C.len('google', '{KeyWord:Linen Shirts}') === 12 && G(H + '{KeyWord:Linen Shirts for Men}').fix === 0);
ok('two headlines: add 1', has(G(H), 'fix', /^Add 1 headline$/));
ok('16 headlines: too many', has(G(Array.from({ length: 16 }, (_, i) => 'Line number ' + i).join('\n')), 'fix', /Too many/));
ok('duplicate headline', has(G(H + 'linen shirts'), 'fix', /Used twice/));
ok('capitals on Google', has(G(H + 'FLOWERS today'), 'fix', /capitals/));
ok('ASAP, SEO and CRM are fine', !has(G(H + 'SEO and CRM Help ASAP'), 'fix', /capitals/));
ok('repeated punctuation on Google', has(G(H + 'Fresh flowers!!'), 'fix', /punctuation/));
ok('one exclamation mark and an ellipsis are not flagged', !G(H + 'Fresh flowers! Soon...').findings.some((x) => /punctuation/.test(x.title)));
ok('emoji on Google', has(G(H + 'Fresh flowers 🌷'), 'fix', /Emoji/));
ok('trademark sign is not an emoji', !has(G(H + 'Acme® Flowers'), 'fix', /Emoji/));
ok('phone numbers on Google', ['Call +31 20 123 4567', 'Call 020 123 4567', 'Call (555) 123-4567'].every((t) => has(G(H + t), 'fix', /phone/)));
ok('prices, years and ranges are not phone numbers', ['From €1,250 to €2,400', '2026-2027 Planner', 'Over 100 000 Sold', 'Open 08:00-18:00'].every((t) => !has(G(H + t), 'fix', /phone/)));
ok('*flowers* flagged, 5* hotel fine', has(G(H + '*flowers* today'), 'fix', /symbols/) && !has(G(H + '5* Hotel in Rome'), 'fix', /symbols/));
ok('placeholder', has(G(H + 'Flowers in [City]'), 'fix', /Unfinished/));

const long = run('meta', { primary: 'Get 20% off. ' + 'a '.repeat(90), headline: 'Linen' });
ok('Meta: over 150 is a check, not a fix', has(long, 'warn', /cut off/) && long.fix === 0, long.findings);
for (const t of ['Are you overweight? Get 10 tips', 'Do you have diabetes? See 5 recipes', "You're in debt? Get help in 2 days", 'Are you a Christian? Join 40 others', 'Are you over 50? Get a quote', 'Suffering from depression? Get help now.', 'Meet other Buddhists', 'Are you Christian?', 'Do you have diabetes?', 'Are you 18 years old?', 'Are you bankrupt? Check out our services.'])
  ok('Meta personal attribute: ' + t, has(run('meta', { primary: t }), 'fix', /personal/));
for (const t of ['Are you ready for summer? Shop 12 colours', 'Are you looking for black shoes? See 40 styles', 'Do you have a garden? Get 3 free plans', 'You are over the moon', 'Are you Black Friday ready?', 'Help for people in debt', 'Depression counseling', 'New diabetes treatment available', 'Help for people suffering from anxiety', 'Meet Buddhist singles'])
  ok('Meta ordinary text: ' + t, !has(run('meta', { primary: t }), 'fix', /personal/));
ok('Meta: capitals are only a tip', has(run('meta', { primary: 'SALE on linen, shop 12 colours' }), 'tip', /capitals/));

ok('TikTok: link, @ and hashtag', has(run('tiktok', { caption: 'See yourshop.com @you #linen' }), 'fix', /links and @ mentions and hashtags/));
ok('TikTok: plain caption is fine', run('tiktok', { caption: 'Get linen in 24 hours' }).findings.length === 0);
ok('Pinterest: past 40 characters is a check', has(run('pinterest', { title: 'Light linen shirts for men in 12 colours and sizes' }), 'warn', /Only the start/));
ok('Snapchat: 34 allowed, 35 not', !run('snapchat', { headline: 'a'.repeat(34) }).fix && run('snapchat', { headline: 'a'.repeat(35) }).fix === 1);

const bare = run('meta', { primary: 'Linen shirts for warm summer days' });
ok('no next step and no number are tips', bare.tip === 2 && bare.fix === 0, bare.findings);
const claim = run('meta', { primary: 'The best shirts. Get 12 colours of premium quality' });
ok('claims and vague phrases', has(claim, 'warn', /claim/) && has(claim, 'tip', /anyone/), claim.findings);
ok('empty input', Object.keys(C.PLATFORMS).every((p) => run(p, {}).empty && run(p).empty));
ok('every example shows something', Object.keys(C.PLATFORMS).every((p) => run(p, C.EXAMPLES[p]).findings.length > 0));
const levels = run('google', C.EXAMPLES.google).findings.map((x) => ['fix', 'warn', 'tip'].indexOf(x.level));
ok('fixes come first', levels.every((v, i) => !i || v >= levels[i - 1]), levels);
ok('report names the checker', /joincamo\.com\/ad-copy-checker/.test(C.report('meta', run('meta', C.EXAMPLES.meta))));
console.log(`${pass + fail} checks run, ${pass} passed, ${fail} failed.`);
process.exit(fail ? 1 : 0);
