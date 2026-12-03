// landing page (site/index.html) at laptop, iPad and phone sizes: no errors or failed requests, no sideways scroll,
// the demo button plays, shows section · time and pauses, every internal link and image answers 200, and I flips the theme.
import { chromium } from 'playwright';
import { ROOT, OUT } from './lib.mjs';
const b = await chromium.launch({channel:'chrome', args:['--autoplay-policy=no-user-gesture-required']});
const errs = [], fail = m => { console.log('FAIL ' + m); errs.push(m); };
const checked = new Map();   // url -> status, shared across sizes
const SIZES = [['laptop', 1512, 855, false], ['ipad', 820, 1180, true], ['phone', 390, 844, true]];
for (const [name, w, h, touch] of SIZES) {
  const c = await b.newContext({viewport:{width:w, height:h}, deviceScaleFactor:2, hasTouch:touch, isMobile:name === 'phone'});
  const p = await c.newPage(), bad = [];
  p.on('pageerror', e => bad.push('pageerror ' + e.message));
  p.on('console', m => { if (m.type() === 'error') bad.push('console ' + m.text()); });
  p.on('requestfailed', r => { const f = r.failure()?.errorText || ''; if (!(r.resourceType() === 'media' && /ABORTED/.test(f))) bad.push('requestfailed ' + r.url() + ' ' + f); });
  p.on('response', r => { if (r.status() >= 400) bad.push('http ' + r.status() + ' ' + r.url()); });
  // keep hold of the demo's Audio element so we can read its clock
  await p.addInitScript(() => { const A = window.Audio; window.__au = []; window.Audio = function (...a) { const x = new A(...a); window.__au.push(x); return x; }; window.Audio.prototype = A.prototype; });
  await p.goto(ROOT, {waitUntil:'load'}); await p.waitForTimeout(600);

  // walk down the page so every lazy image loads, then back up
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += h * .8) { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(120); }
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);

  const m = await p.evaluate(() => ({sw: document.documentElement.scrollWidth, bw: document.body.scrollWidth, iw: innerWidth,
    wide: [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest('.sky'); }).slice(0, 5).map(e => e.tagName + '.' + e.className)}));
  if (m.sw > m.iw || m.bw > m.iw) fail(`${name}: sideways scroll ${m.sw}/${m.bw} > ${m.iw} ${m.wide.join(' ')}`);
  const broken = await p.evaluate(() => [...document.images].filter(i => i.currentSrc && i.complete && !i.naturalWidth).map(i => i.currentSrc));
  if (broken.length) fail(`${name}: images that didn't decode ${broken.join(' ')}`);
  await p.screenshot({path: `${OUT}landing-${name}.png`});

  // every internal link, image (all srcset widths, lazy ones too), icon, manifest and the demo audio
  const urls = await p.evaluate(() => {
    const u = new Set(), add = s => { if (s) u.add(new URL(s, location.href).href.split('#')[0]); };
    document.querySelectorAll('a[href]').forEach(a => { const h = a.getAttribute('href'); if (!h.startsWith('#')) add(h); });
    document.querySelectorAll('img').forEach(i => { add(i.getAttribute('src')); add(i.dataset.src);
      for (const ss of [i.getAttribute('srcset'), i.dataset.srcset]) (ss || '').split(',').forEach(x => add(x.trim().split(/\s+/)[0])); });
    document.querySelectorAll('link[href]').forEach(l => { if (!/canonical/.test(l.rel)) add(l.getAttribute('href')); });
    document.querySelectorAll('link[imagesrcset]').forEach(l => l.getAttribute('imagesrcset').split(',').forEach(x => add(x.trim().split(/\s+/)[0])));
    add('audio/bristol-rain.m4a');
    return [...u].filter(x => x.startsWith(location.origin));
  });
  const hashes = await p.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href')).filter(h => h.length > 1 && !document.getElementById(h.slice(1))));
  if (hashes.length) fail(`${name}: links to missing anchors ${hashes.join(' ')}`);
  for (const u of urls) {
    if (!checked.has(u)) { const r = await p.request.get(u); checked.set(u, r.status()); }
    if (checked.get(u) !== 200) fail(`${name}: ${checked.get(u)} ${u}`);
  }

  // theme hotkey: I steps mpk -> studio -> retro -> mpk, buttons and pictures follow
  const th = async () => p.evaluate(() => [[...document.querySelectorAll('.seg button')].findIndex(x => x.getAttribute('aria-pressed') === 'true'),
    [...document.querySelectorAll('#stack img')].findIndex(x => x.classList.contains('on'))]);
  const t0 = await th(); await p.keyboard.press('i'); await p.waitForTimeout(1500); const t1 = await th();
  await p.keyboard.press('i'); await p.waitForTimeout(1500); await p.keyboard.press('i'); await p.waitForTimeout(1500); const t3 = await th();
  if (t0.join() !== '0,0' || t1.join() !== '1,1' || t3.join() !== '0,0') fail(`${name}: theme hotkey ${JSON.stringify([t0, t1, t3])}`);

  // the demo: play, label shows "section · m:ss" and moves on, then pause holds still
  await p.click('#hear'); await p.waitForTimeout(3500);
  const d1 = await p.evaluate(() => ({lbl: document.querySelector('#hear .lbl').textContent, on: document.getElementById('hear').classList.contains('on'),
    t: window.__au[0]?.currentTime ?? -1, paused: window.__au[0]?.paused, prog: getComputedStyle(document.getElementById('hear')).getPropertyValue('--p'), now: document.getElementById('nowp').textContent}));
  if (!d1.on || d1.paused || !(d1.t > 1) || !/^(intro|verse) · 0:0\d$/.test(d1.lbl) || !(+d1.prog > 0)) fail(`${name}: demo didn't play ${JSON.stringify(d1)}`);
  await p.click('#hear'); await p.waitForTimeout(300);
  const d2 = await p.evaluate(() => ({lbl: document.querySelector('#hear .lbl').textContent, on: document.getElementById('hear').classList.contains('on'), t: window.__au[0].currentTime, paused: window.__au[0].paused}));
  await p.waitForTimeout(1000);
  const t2 = await p.evaluate(() => window.__au[0].currentTime);
  if (d2.on || !d2.paused || !/^paused · 0:0\d$/.test(d2.lbl) || Math.abs(t2 - d2.t) > .05) fail(`${name}: demo didn't pause ${JSON.stringify([d2, t2])}`);

  console.log(name, JSON.stringify({scroll: [m.sw, m.iw], urls: urls.length, theme: [t0, t1, t3], playing: d1.lbl, paused: d2.lbl}));
  if (bad.length) { console.log(name, 'page problems', bad); errs.push(...bad.map(x => name + ' ' + x)); }
  await c.close();
}
console.log('errors', errs);
await b.close();
