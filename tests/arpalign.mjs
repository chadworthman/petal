// arps as *heard* against the drums (~40 s). Taps the chord buses and the drum bus with an AudioWorklet, finds each
// note's real onset and compares it with where the swung grid puts the hats. Catches: arps not following swing,
// slow-attack sounds (pad, juno) smearing behind the beat, sampled instruments' lead-in silence, the 6/8 rate,
// a tempo change landing before the bar line, and the drum grid losing its phase after a main-thread stall.
import { chromium } from 'playwright';
import { U } from './lib.mjs';

const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const errors = [];
let fails = 0;
const check = (ok, what, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ' · ' + detail : ''}`); };
async function page() {
  const c = await b.newContext(); await c.addInitScript(() => { localStorage.clear(); sessionStorage.setItem('petal.smpnag', 'x'); });
  const p = await c.newPage(); p.on('pageerror', e => errors.push(e.message));
  await p.goto(U); await p.waitForFunction(() => typeof ensureStart === 'function', null, { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}

// 1. heard onsets: [sound, perform, rate, swing knob] → median / p90 ms behind the groove, and how many onsets were clear
for (const [snd, pm, rate, sw, maxMed] of [['pluck', 'up', '1/16', .8, 6], ['pad', 'up', '1/16', 0, 20], ['juno', 'up2', '1/16', 0, 20], ['vibes', 'up', '1/16', .8, 15]]) {
  const p = await page();
  const r = await p.evaluate(async ([snd, pm, rate, sw]) => {
    ensureStart(); await loadDrums(); for (const s of Object.keys(LSMP)) await loadLocal(s);
    const ctx = A.ctx;
    const src = `class R extends AudioWorkletProcessor{constructor(){super();this.t0=null;this.a=[];this.b=[];this.port.onmessage=()=>this.port.postMessage({t0:this.t0,a:this.a,b:this.b})}
      process(i){if(this.t0===null)this.t0=currentTime;const x=i[0][0],y=i[1][0];this.a.push(x?x.slice():new Float32Array(128));this.b.push(y?y.slice():new Float32Array(128));return true}}registerProcessor('rec',R)`;
    await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([src], { type: 'application/javascript' })));
    setGroove(sw, 0); S.vary = false; setBpm(110); S.beat = BEATS.findIndex(x => x.name === 'rock');
    S.beatEdits = { rock: { kick: '................', snare: '................', hat: 'x'.repeat(16) } };   // hats on every 16th: the grid made audible
    setKnob(KI('sound'), soundValue(snd)); setKnob(KI('perform'), perfValue(pm)); setKnob(KI('rate'), divValue(rate)); setKnob(KI('strum'), 0);
    S.bass = false; setDrumFx(0, 0);
    const G = [], N = []; let n_ = 0;
    Object.defineProperty(D, 'next', { configurable: true, get: () => n_, set: v => { n_ = v; const bt = beat(); G.push([v, D.i % bt.len, stepDur(bt), swingOf(bt)]); } });
    const sv = window.startVoice; window.startVoice = function (...a) { const v = sv.apply(this, a); if (a.length === 3) N.push(a[1]); return v; };
    await toggleDrums(true); await new Promise(r => setTimeout(r, 400));
    const rec = new AudioWorkletNode(ctx, 'rec', { numberOfInputs: 2, numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit' });
    A.chordBus.connect(rec, 0, 0); A.cleanBus.connect(rec, 0, 0); A.drumBus.connect(rec, 0, 1);
    onMidi({ data: [0x90, 57, 100] }); await new Promise(r => setTimeout(r, 4000)); onMidi({ data: [0x80, 57, 0] });
    const got = await new Promise(res => { rec.port.onmessage = e => res(e.data); rec.port.postMessage(0); });
    toggleDrums(false); window.startVoice = sv; delete D.next; D.next = n_; S.beatEdits = {};
    const sr = ctx.sampleRate, cat = arr => { const o = new Float32Array(arr.length * 128); arr.forEach((x, i) => o.set(x, i * 128)); return o; };
    const ca = cat(got.a), cb = cat(got.b), t0 = got.t0;
    // onset near T: where the 0.5 ms peak envelope first passes 30% of the way from what was already sounding to the window's peak
    const onset = (x, T) => { const i0 = Math.round((T - t0 - .015) * sr), i1 = Math.round((T - t0 + .06) * sr); if (i0 < 0 || i1 >= x.length) return null;
      const h = Math.round(.0005 * sr), env = []; for (let i = i0; i < i1; i += h) { let m = 0; for (let j = i; j < i + h; j++) m = Math.max(m, Math.abs(x[j])); env.push(m); }
      const base = Math.max(...env.slice(0, 20)), pk = Math.max(...env); if (pk < base * 1.3 + 1e-4) return null;
      return i0 / sr + t0 + env.findIndex(e => e >= base + (pk - base) * .3) * h / sr - T; };
    const pos = t => { let best = null; for (const g of G) { const q = g[0] + (g[1] % 2 ? g[3] * g[2] : 0); if (best == null || Math.abs(t - q) < Math.abs(t - best)) best = q; } return best; };
    const arp = [], hat = [], notes = N.slice(2).filter(T => T < G[G.length - 1][0]);
    for (const T of notes) { const o = onset(ca, T); if (o != null) arp.push((T + o - pos(T)) * 1000); }
    for (const g of G.slice(4, -4)) { const T = g[0] + (g[1] % 2 ? g[3] * g[2] : 0), o = onset(cb, T); if (o != null) hat.push(o * 1000); }
    const med = a => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : NaN, p90 = a => a.length ? a.sort((x, y) => x - y)[Math.floor(a.length * .9)] : NaN;
    return { n: notes.length, clear: arp.length, med: med(arp), p90: p90(arp), hat: med(hat), swing: swingOf(beat()) };
  }, [snd, pm, rate, sw]);
  check(r.clear >= r.n * (snd === 'juno' ? .6 : .75) && r.med <= maxMed && r.p90 <= maxMed + 8 && Math.abs(r.hat) <= 3,
    `${snd} ${pm} ${rate}${r.swing ? ` · swing ${Math.round(r.swing * 100)}%` : ''} heard on the groove`,
    `${r.clear}/${r.n} clear onsets · median ${r.med?.toFixed(1)} ms, p90 ${r.p90?.toFixed(1)} ms behind (≤ ${maxMed}) · hats ${r.hat?.toFixed(1)} ms`);
  await p.context().close();
}

// 2. timing: 6/8 rates, a deferred tempo change, a stall
const p = await page();
const t = await p.evaluate(async () => {
  ensureStart(); await loadDrums(); setGroove(0, 0); S.vary = false;
  const wait = ms => new Promise(r => setTimeout(r, ms)), out = {};
  // 6/8: an eighth-note arp is 2 grid steps (1/3 of the dotted-quarter beat), not a dotted eighth
  S.beat = BEATS.findIndex(x => x.name === 'ballad'); setBpm(60); setKnob(KI('rate'), divValue('1/8'));
  out.r68 = +(stepSec() / stepDur(beat())).toFixed(3);
  S.beat = BEATS.findIndex(x => x.name === 'rock'); out.r44 = +(stepSec() / stepDur(beat())).toFixed(3);
  // a tempo change queued for the bar line: the drums keep the old tempo to the end of the bar
  setBpm(100); const G = []; let n_ = 0;
  Object.defineProperty(D, 'next', { configurable: true, get: () => n_, set: v => { n_ = v; G.push([v, D.i % beat().len]); } });
  await toggleDrums(true); await wait(700);
  D.bpmNext = 140; await wait(2600);
  const sd0 = 60 / 100 / 4, sd1 = 60 / 140 / 4, gaps = [];
  for (let i = 1; i < G.length; i++) gaps.push([G[i - 1][1], +(G[i][0] - G[i - 1][0]).toFixed(5)]);
  const k = gaps.findIndex(g => Math.abs(g[1] - sd1) < 1e-4);
  out.changeAt = k < 0 ? null : gaps[k][0];                         // the step the new tempo starts on (0 = the downbeat)
  out.slowBefore = gaps.slice(0, k).every(g => Math.abs(g[1] - sd0) < 1e-4);
  // a 400 ms main-thread stall: missed steps are counted off, the grid keeps its phase
  const ref = G[G.length - 1][0], t1 = performance.now(); while (performance.now() - t1 < 400) {}
  const n0 = G.length; await wait(800); toggleDrums(false); delete D.next; D.next = n_;
  out.phase = +Math.max(...G.slice(n0).map(([x]) => { const f = ((x - ref) / sd1) % 1; return Math.min(Math.abs(f), 1 - Math.abs(f)) * sd1 * 1000; })).toFixed(2);
  return out;
});
check(t.r68 === 2 && t.r44 === 2, '1/8 arp = 2 grid steps in 6/8 and 4/4', `6/8 ${t.r68} · 4/4 ${t.r44}`);
check(t.changeAt === 0 && t.slowBefore, 'a queued tempo change starts on the downbeat', `new tempo from step ${t.changeAt} · old tempo before it: ${t.slowBefore}`);
check(t.phase < .5, 'the drum grid keeps its phase after a 400 ms stall', `${t.phase} ms off`);
console.log('errors', JSON.stringify(errors));
await b.close();
process.exit(fails || errors.length ? 1 : 0);
