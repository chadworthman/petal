// arps + patterns stay on the drum grid: a late start, a tempo change mid-bar, a meter change and a perform switch
// mid-chord must not leave notes off the grid, and an arp restarts on every downbeat (~15 s).
import { chromium } from 'playwright';
import { U } from './lib.mjs';

const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const errors = [];
let fails = 0;
const check = (ok, what, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ' · ' + detail : ''}`); };
const c = await b.newContext(); await c.addInitScript(() => sessionStorage.setItem('petal.smpnag', 'x'));
const p = await c.newPage();
p.on('pageerror', e => errors.push(e.message));
await p.goto(U); await p.waitForFunction(() => typeof ensureStart === 'function', null, { timeout: 15000 }); await p.waitForTimeout(300);

const r = await p.evaluate(async () => {
  ensureStart(); await loadDrums();
  const L = { grid: [], notes: [], bars: [] };
  let n_ = D.next;
  Object.defineProperty(D, 'next', { configurable: true, get: () => n_, set: v => { n_ = v; const bt = beat(); L.grid.push([v, D.i % bt.len, stepDur(bt), swingOf(bt)]); } });
  const sv = window.startVoice;
  window.startVoice = function (...a) { const v = sv.apply(this, a); if (a.length === 3 && isSeq(perf())) { const q = stepSec() * S.bpm / 60; L.notes.push([a[1], a[0], perf(), stepSec(), Math.abs(q * 4 - Math.round(q * 4)) > 1e-6]); } return v; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  setGroove(0, 0); S.vary = false; setBpm(120); S.beat = BEATS.findIndex(x => x.name === 'rock');
  setKnob(KI('perform'), perfValue('up')); setKnob(KI('rate'), divValue('1/16'));
  await toggleDrums(true); await wait(300);
  onMidi({ data: [0x90, 62, 100] }); await wait(1700);                              // a chord pressed off the grid
  setBpm(97); await wait(1300);                                                     // tempo change mid-bar
  selectBeat(BEATS.findIndex(x => x.name === 'odd rock')); await wait(3400);        // 7/8 from the next bar
  setKnob(KI('perform'), perfValue('p3')); await wait(1500);                        // a perform switch mid-chord
  setKnob(KI('rate'), divValue('1/8T')); await wait(1500);                          // triplets against the straight grid
  onMidi({ data: [0x80, 62, 0] }); toggleDrums(false); await wait(200);
  window.startVoice = sv; delete D.next; D.next = n_;
  const G = L.grid, out = { n: 0, off: [], restart: 0, bars: 0 };
  let prev = -1;
  for (const [at, note, pm, step, tri] of L.notes) {
    if (PATTERNS[pm] && at - prev < .04 && at >= prev) continue;                    // pattern chords strum a few ms per note: time the first
    prev = at; if (at > G[G.length - 1][0]) continue;
    if (++out.n === 1) continue;                                                     // the first note answers the key press (up to 70 ms late, by design)
    // nearest grid step, or for triplets the nearest third of a beat from the bar line
    let best = 1e9;
    if (tri) {                                                                       // triplets: steps counted from the bar line
      const bar = G.filter(g => g[1] === 0 && g[0] <= at + .002).pop(), d = (at - bar[0]) / step; best = (d - Math.round(d)) * step;
    } else for (const [t] of G) { const d = at - t; if (Math.abs(d) < Math.abs(best)) best = d; }
    if (Math.abs(best) > .002) out.off.push(+(best * 1000).toFixed(1) + '@' + pm + ':' + out.n);
  }
  // arp restarts: every downbeat in the 'up' stretch plays the arp's first (lowest) note
  for (const [t, i] of G) if (i === 0) { const nt = L.notes.find(x => Math.abs(x[0] - t) < .002 && x[2] === 'up'); if (nt) { out.bars++; if (nt[1] === Math.min(...L.notes.filter(x => x[2] === 'up').map(x => x[1]))) out.restart++; } }
  return out;
});
check(r.n > 40, 'arp + pattern notes played', String(r.n));
check(!r.off.length, 'every note on the drum grid', r.off.length ? `${r.off.length} off: ${r.off.slice(0, 8).join(', ')} ms` : `${r.n} notes`);
check(r.bars >= 3 && r.restart === r.bars, 'arp restarts on each downbeat', `${r.restart}/${r.bars} bars`);
console.log('errors', JSON.stringify(errors));
await b.close();
process.exit(fails || errors.length ? 1 : 0);
