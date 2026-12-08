// stems: arm, play a 3-bar song, and check the WAVs (written to the browser's private file system in place of a picked folder):
// same length, float stereo headers, bar 1 at the first sample, silent parts dropped, the mix in its own folder
import { chromium } from 'playwright';
import { U } from './lib.mjs';
const b = await chromium.launch({channel:'chrome', args:['--autoplay-policy=no-user-gesture-required', '--mute-audio']}); const p = await b.newPage(); const errors = []; p.on('pageerror', e => errors.push(e.message));
await p.goto(U); await p.evaluate(() => { localStorage.clear(); sessionStorage['petal.smpnag'] = 'x'; }); await p.reload(); await p.waitForFunction(() => typeof ensureStart === 'function');
const r = await p.evaluate(async () => {
  const root = await navigator.storage.getDirectory(); for await (const k of root.keys()) await root.removeEntry(k, {recursive:true});
  window.showDirectoryPicker = async () => root;
  ensureStart(); await new Promise(r => setTimeout(r, 300));
  S.arr = [{s:"verse", n:2, ch:"C F"}, {s:"end", n:1}];
  await recStems(); const armed = ST.state;
  arrPlay();
  const t0 = Date.now(); while (ST.state && Date.now() - t0 < 40000) await new Promise(r => setTimeout(r, 200));
  const out = {armed, left: ST.state, sr: A.ctx.sampleRate, bpm: S.bpm, files: {}};
  const read = async (dir, name) => { const buf = await (await (await dir.getFileHandle(name)).getFile()).arrayBuffer(), v = new DataView(buf);
    const tag = o => String.fromCharCode(...new Uint8Array(buf, o, 4)), f = new Float32Array(buf.slice(58));
    let first = -1, peak = 0; for (let i = 0; i < f.length; i++) { const x = Math.abs(f[i]); if (x > peak) peak = x; if (first < 0 && x > .01) first = i >> 1; }
    return {riff: tag(0), wave: tag(8), fmt: v.getUint16(20, true), ch: v.getUint16(22, true), bits: v.getUint16(34, true), fact: v.getUint32(46, true), data: v.getUint32(54, true), bytes: buf.byteLength, first, peak}; };
  const sub = [];
  for await (const [k, h] of root.entries()) sub.push(h);
  out.dirs = sub.map(h => h.name);
  const d = sub[0]; if (!d) return out;
  for await (const [k, h] of d.entries()) if (h.kind === "file") out.files[k] = await read(d, k);
  out.mix = await read(await d.getDirectoryHandle("mix"), "petal mix.wav");
  return out;
});
console.log(JSON.stringify(r, null, 1));
const fail = m => console.log('FAIL ' + m);
if (r.armed !== 'armed') fail('not armed before the drums: ' + r.armed);
if (r.left) fail('still ' + r.left);
if (r.dirs.length !== 1) fail('expected one folder, got ' + r.dirs);
const names = Object.keys(r.files).sort();
for (const n of ['1 drums.wav', '2 bass.wav', '3 chords.wav']) if (!names.includes(n)) fail('missing ' + n);
for (const n of ['4 lead.wav', '5 loop.wav', '7 vinyl.wav']) if (names.includes(n)) fail('silent stem kept: ' + n);
const all = [...Object.values(r.files), r.mix];
const bar = 60 / r.bpm * 4, secs = (r.mix?.fact || 0) / r.sr;
for (const f of all) {
  if (f.riff !== 'RIFF' || f.wave !== 'WAVE' || f.fmt !== 3 || f.ch !== 2 || f.bits !== 32) fail('bad header ' + JSON.stringify(f));
  if (f.fact !== r.mix.fact || f.data !== f.fact * 8 || f.bytes !== 58 + f.data) fail('length mismatch ' + JSON.stringify(f));
}
if (secs < 3 * bar || secs > 3 * bar + 9) fail(`length ${secs.toFixed(2)} s for 3 bars of ${bar.toFixed(2)} s + tail`);
const d = r.files['1 drums.wav']; if (!d || d.first < 0 || d.first > r.sr * .01) fail('drums don\'t start on the first sample: ' + d?.first);
console.log(`stems ${names.join(', ')} · ${secs.toFixed(2)} s · drums from sample ${d?.first}`);
console.log('errors', JSON.stringify(errors)); await b.close();
