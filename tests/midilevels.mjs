// imports a .mid through petal's midi importer, plays it, and prints per-bar peak / rms (dBFS) before the tape saturation and at the output.
// node tests/midilevels.mjs "drafts/covers/in your eyes (no vocal).mid" [bars=48] [tempo×=1.5]
import { chromium } from 'playwright';
import fs from 'fs';
import { U } from './lib.mjs';
const [file, nBars = 48, fast = 1.5] = process.argv.slice(2);
const bytes = [...fs.readFileSync(file)], name = file.split('/').pop();
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const p = await b.newPage(), errors = [];
p.on('pageerror', e => errors.push(e.message));
await p.goto(U); await p.waitForFunction(() => typeof ensureStart === 'function');
await p.evaluate(async ([bytes, name, fast]) => {
  ensureStart(); await new Promise(r => setTimeout(r, 300));
  await impFile(new File([new Uint8Array(bytes)], name));
  IMP.count = false; setBpm(IMP.t.bpm * fast);
  const mk = n => { const a = A.ctx.createAnalyser(); a.fftSize = 2048; n.connect(a); return a; };
  const an = {pre: mk(A.nd.pre), out: mk(A.master), drums: mk(A.drumBus)}, buf = new Float32Array(2048);
  window.LV = {};
  const tick = () => { const k = IMP.cur; for (const [nm, a] of Object.entries(an)) { a.getFloatTimeDomainData(buf); let pk = 0, ss = 0; for (const x of buf) { pk = Math.max(pk, Math.abs(x)); ss += x * x; }
    const L = (LV[k] ||= {}); const o = (L[nm] ||= {pk: 0, ss: 0, n: 0}); o.pk = Math.max(o.pk, pk); o.ss += ss / buf.length; o.n++; } };
  setInterval(tick, 20);
  toggleDrums(true);
}, [bytes, name, +fast]);
const parts = await p.evaluate(() => IMP.t.parts.map(P => `${P.name}→${P.snd}${P.vol ? ' vol' : ''}`).join(' · '));
console.log(parts);
await p.waitForFunction(n => IMP.cur >= n || !D.on, +nBars, { timeout: 600000, polling: 500 });
const LV = await p.evaluate(() => LV);
const db = x => (20 * Math.log10(Math.max(x, 1e-6))).toFixed(1).padStart(6);
let hot = 0;
for (const k of Object.keys(LV).map(Number).sort((a, b) => a - b)) {
  const L = LV[k], r = o => Math.sqrt(o.ss / o.n);
  if (L.pre.pk > 1.43) hot++;   // satIn .7: the shaper clamps past 1/0.7
  console.log(`bar ${String(k + 1).padStart(3)}  pre pk ${db(L.pre.pk)} rms ${db(r(L.pre))}   master pk ${db(L.out.pk)} rms ${db(r(L.out))}   drums pk ${db(L.drums.pk)}${L.pre.pk > 1.43 ? '  CLIP' : ''}`);
}
console.log('bars clipping the saturation:', hot);
console.log('errors', errors);
await b.close();
