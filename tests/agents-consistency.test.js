// One assistant everywhere: CAMO, the chameleon from the logo. The app's
// copy (js/orivenAgent.js), the backend's definition
// (oriven-backend/server/services/agents.js, when checked out next to this
// repository), the homepage (#agents) and the onboarding agree, and none of
// them still offers the six assistants of before. No browser, no network.
// RUN: node tests/agents-consistency.test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');

let pass = 0, fail = 0;
function check(name, ok, info) { if (ok) { pass++; console.log('PASS — ' + name); } else { fail++; console.log('FAIL — ' + name + (info === undefined ? '' : ' :: ' + JSON.stringify(info))); } }

const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const html = read('index.html').replace(/&amp;/g, '&');
const home = read('home.html');
const agentJs = read('js/orivenAgent.js');
const ob = read('js/onboardingFlow.js');
const OLD = /\b(Scout|Vector|Nova|Momentum|Flux)\b/;

const lit = agentJs.slice(agentJs.indexOf('var CAMO = {'), agentJs.indexOf('};', agentJs.indexOf('var CAMO = {')) + 2);
const ctx = {}; vm.createContext(ctx); vm.runInContext(lit.replace('var CAMO', 'this.C'), ctx);
const C = ctx.C || {};
check('the app knows CAMO before the server answers (id, name, colour, hello)', C.id === 'camo' && C.name === 'CAMO' && /^#[0-9A-F]{6}$/i.test(C.color) && C.hello.length > 20, C);
check('the app shows the chameleon logo as CAMO’s face', agentJs.includes('/assets/camo/camo-symbol.png') && fs.existsSync(path.join(ROOT, 'assets', 'camo', 'camo-symbol.png')));
check('the homepage introduces CAMO (#agents), with the logo', /id="agents"/.test(html) && /Meet CAMO, your AI assistant\./.test(html) && /camo-symbol-large\.png/.test(html));
check('…and no longer the six assistants (homepage, prerendered copy, footer)', !/id="agent-(scout|vector|nova|momentum|metric|flux)"/.test(html + home) && !/<h2>Assistants<\/h2>/.test(html + home) && !/six assistants/i.test(html + home));
check('the onboarding has no assistant choice', !/var ASSISTANTS = \[/.test(ob) && !/Choose your AI assistant/.test(ob) && !/\{ id: 'assistant', t:/.test(ob) && !OLD.test(ob.replace(/Nova (campanha|senha|simulação)/g, '')));
check('the creature script of the six is gone', !fs.existsSync(path.join(ROOT, 'js', 'landing-creatures.js')) && !/landing-creatures\.js/.test(read('app.html') + html + home));

const be = path.join(ROOT, '..', 'oriven-backend', 'server', 'services', 'agents.js');
if (fs.existsSync(be)) {
  const B = require(be);
  check('backend has one assistant, CAMO', B.ORDER.join(',') === 'camo' && B.DEFAULT_AGENT === 'camo');
  const b = B.AGENTS.camo;
  check('backend and app agree on name, role, colour, tone, hello and strengths', b.name === C.name && b.role === C.role && b.color.toUpperCase() === C.color.toUpperCase() && b.tone === C.tone && b.hello === C.hello && JSON.stringify(b.strengths) === JSON.stringify(C.strengths) && JSON.stringify(b.alsoHelps) === JSON.stringify(C.alsoHelps), { b, C });
} else console.log('SKIP — backend not checked out next to this repository');

// Page keys: the server's (services/pageKeys.js — Marketing Plan tasks,
// Progress, the assistant's "open page") and the browser's map
// (js/pageRegistry.js) are the same list; every plan action has a page.
{
  const reg = fs.readFileSync(path.join(ROOT, 'js', 'pageRegistry.js'), 'utf8');
  const rctx = { window: {} }; vm.createContext(rctx); vm.runInContext(reg, rctx);
  const fe = rctx.window.orvPages.keys.slice().sort();
  const pk = path.join(ROOT, '..', 'oriven-backend', 'server', 'services', 'pageKeys.js');
  if (fs.existsSync(pk)) {
    const beKeys = Object.keys(require(pk).PAGES).sort();
    check('page keys: the browser opens exactly the pages the server can point to', JSON.stringify(fe) === JSON.stringify(beKeys), { fe, be: beKeys });
    const cat = require(path.join(ROOT, '..', 'oriven-backend', 'server', 'services', 'planCatalog.js')).ACTIONS;
    check('every Marketing Plan action opens a page the browser knows', Object.keys(cat).every((id) => fe.includes(cat[id].page)), Object.keys(cat).filter((id) => !fe.includes(cat[id].page)));
  } else console.log('SKIP — backend page keys not checked out next to this repository');
  check('the four new pages have a key: competitor-analysis, creative-testing, audience-builder, campaign-comparison', ['competitor-analysis', 'creative-testing', 'audience-builder', 'campaign-comparison'].every((k) => fe.includes(k)));
}

console.log(`\n${pass + fail} checks run, ${pass} passed, ${fail} failed.`);
process.exit(fail ? 1 : 0);
