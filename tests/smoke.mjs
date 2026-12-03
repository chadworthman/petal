// smoke test: the quick safety check before a small publish (~1 min).
// app + guide load clean, the page fits, a chord plays, drums run, the service worker registers,
// every demo song starts and gets 2 arrangement blocks in (tempo pushed up), and your state comes back after each demo.
import { chromium } from 'playwright';
import { U, ROOT, OUT } from './lib.mjs';

const WORKERS = +(process.env.PETAL_SMOKE_WORKERS || 6);   // demo songs run in parallel pages
const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const errors = [], consoleErrs = [];
let fails = 0;
const check = (ok, what, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ' · ' + detail : ''}`); };
const page = async (w, h) => {
  const c = await b.newContext({ viewport: { width: w, height: h } });
  await c.addInitScript(() => sessionStorage.setItem('petal.smpnag', 'x'));
  const p = await c.newPage();
  p.on('pageerror', e => errors.push(`${p.url()} ${e.message}`));
  p.on('console', m => m.type() === 'error' && consoleErrs.push(`${p.url()} ${m.text()}`));
  return p;
};

// 1. app + guide load at 1440x900; chord, drums, service worker
const main = async () => {
  const p = await page(1440, 900);
  await p.goto(U); await p.waitForFunction(() => typeof ensureStart === 'function', null, { timeout: 15000 });
  await p.waitForTimeout(600);
  check(await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth), 'fits 1440x900');
  await p.evaluate(() => ensureStart());
  await p.evaluate(() => { onMidi({ data: [0x99, 37, 100] }); onMidi({ data: [0x90, 62, 100] }); });
  await p.waitForTimeout(250);
  const ch = await p.evaluate(() => [S.active, S.playing.size, $('name').textContent]);
  check(ch[0] && ch[1] > 0, 'chord plays', JSON.stringify(ch));
  await p.evaluate(() => { onMidi({ data: [0x89, 37, 0] }); onMidi({ data: [0x80, 62, 0] }); });
  await p.evaluate(() => toggleDrums(true)); const i0 = await p.evaluate(() => D.i);
  await p.waitForTimeout(1200);
  const dr = await p.evaluate(i0 => [D.on, D.i - i0, Object.keys(D.buf || {}).length], i0);
  check(dr[0] && dr[1] > 0, 'drums run', `on ${dr[0]} · steps ${dr[1]} · samples ${dr[2]}`);
  await p.evaluate(() => toggleDrums(false));
  const sw = await p.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(r => !!r.active), new Promise(r => setTimeout(() => r(false), 8000))]));
  check(sw, 'service worker registers');
  await p.screenshot({ path: OUT + 'smoke-1440.png' });
  const g = await page(1440, 900);
  await g.goto(ROOT + 'guide.html'); await g.waitForTimeout(500);
  check(await g.evaluate(() => document.querySelectorAll('section').length > 0), 'guide loads');
};

// 2. fit at 1512x855 (MacBook Air)
const fit = async () => {
  const p = await page(1512, 855);
  await p.goto(U); await p.waitForFunction(() => typeof ensureStart === 'function', null, { timeout: 15000 });
  await p.waitForTimeout(600); await p.evaluate(() => ensureStart()); await p.waitForTimeout(200);
  const d = await p.evaluate(() => [document.documentElement.scrollHeight, innerHeight, document.documentElement.scrollWidth, innerWidth]);
  check(d[0] <= d[1] && d[2] <= d[3], 'fits 1512x855', `h ${d[0]}/${d[1]} w ${d[2]}/${d[3]}`);
  await p.screenshot({ path: OUT + 'smoke-1512.png' });
};

// 3. every demo song: starts, advances 2 arrangement blocks, then stop restores your state
const songs = async () => {
  const probe = await page(1440, 900); await probe.goto(U);
  await probe.waitForFunction(() => typeof SONGS !== 'undefined', null, { timeout: 15000 });
  const n = await probe.evaluate(() => SONGS.length); await probe.context().close();
  const groups = Array.from({ length: Math.min(WORKERS, n) }, () => []);
  for (let i = 0; i < n; i++) groups[i % groups.length].push(i);
  await Promise.all(groups.map(async idxs => {
    const p = await page(1440, 900); await p.goto(U);
    await p.waitForFunction(() => typeof playSong === 'function', null, { timeout: 15000 }); await p.waitForTimeout(400);
    for (const i of idxs) {
      const r = await p.evaluate(async i => {
        ensureStart();
        // "your" state: off-default values a demo would overwrite
        setBpm(97); selectBeat(3); S.arr = [{ s: 'verse', n: 3 }, { s: 'chorus', n: 5 }]; S.vary = true; S.swing = .3; S.lock = true; setKnob(0, .37);
        const snap = () => JSON.stringify([Object.fromEntries(SAVE_KEYS.map(k => [k, S[k]])), KNOBS.map(k => k.v)]);
        const before = snap();
        const sg = SONGS[i], mx = Math.max(sg.bpm, ...(sg.segs || []).map(x => x.bpm)), f = 220 / mx;   // as fast as setBpm allows
        sg.bpm = Math.round(sg.bpm * f); for (const x of sg.segs || []) x.bpm = Math.round(x.bpm * f);
        demoName = sg.name; demoFn = () => playSong(sg); playSong(sg);
        const t0 = performance.now(); let blk = -1;
        while (performance.now() - t0 < 45000) {
          await new Promise(r => setTimeout(r, 40));
          if (!demo) break;
          if (AR.on && AR.bb >= 0) blk = Math.max(blk, AR.blk);
          if (blk >= 2) break;
        }
        const during = snap(), alive = !!demo; stopDemo(); await new Promise(r => setTimeout(r, 150));
        const after = snap();
        let diff = [];
        if (after !== before) { const [a, b] = [JSON.parse(before), JSON.parse(after)]; diff = Object.keys(a[0]).filter(k => JSON.stringify(a[0][k]) !== JSON.stringify(b[0][k])); if (JSON.stringify(a[1]) !== JSON.stringify(b[1])) diff.push('knobs'); }
        if (during === before) diff.push('(state never changed during the demo, so the check proves nothing)');
        return { name: sg.name, blk, alive, secs: ((performance.now() - t0) / 1000).toFixed(1), diff };
      }, i);
      check(r.blk >= 2, `demo ${r.name}`, `block ${r.blk} in ${r.secs}s`);
      check(!r.diff.length, `restored after ${r.name}`, r.diff.join(','));
    }
  }));
};

const t0 = Date.now();
await Promise.all([main(), fit(), songs()]);
if (consoleErrs.length) console.log('console errors (info)', [...new Set(consoleErrs)]);
console.log(`smoke ${fails ? 'FAIL' : 'done'} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
console.log('errors', errors);
await b.close();
process.exit(fails || errors.length ? 1 : 0);
