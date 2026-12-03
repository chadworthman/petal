// "first song" tutorial (SONG_TUT), played through by hand: each step's action is done once that step is showing,
// then the step must complete. Prints FAIL if a step doesn't advance.
import { chromium } from 'playwright';
import { U, OUT } from './lib.mjs';
const b = await chromium.launch({ channel: 'chrome', args:['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const p = await b.newPage({viewport:{width:1440,height:900}});
const errs = []; p.on('pageerror', e => errs.push(e.stack));
await p.goto(U); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.evaluate(()=>ensureStart());
await p.click('#helpbtn'); await p.click('#songtut');
const step = () => p.evaluate(() => tut ? tut.i + 1 : 0);
const title = () => p.evaluate(() => $("tuttitle").textContent);
// wait until step n is showing
const at = async (n, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await step() === n) { console.log(n, await title()); return true; } await p.waitForTimeout(150); }
  console.log(`FAIL tutorial stuck at step ${await step()} (${await title()}), wanted ${n}`); return false; };
const chord = async (pads, key) => { await p.evaluate(([pads, key]) => { pads.forEach(id => padOn(padIdx(id))); keyOn(key, .8); keyOff(key); pads.forEach(id => padOff(padIdx(id))); }, [pads, key]); await p.waitForTimeout(150); };
const bar = 240 / 76 * 1000;
const run = async () => {
  if (!await at(1)) return; await p.evaluate(() => selectBeat(BEATS.findIndex(b => b.name === "trip hop")));
  if (!await at(2)) return; await p.evaluate(() => setBpm(76));
  if (!await at(3)) return; await p.evaluate(() => toggleDrums(true));
  if (!await at(4)) return; await p.evaluate(() => setVinyl(.5));
  if (!await at(5)) return; await p.evaluate(() => setKnob(0, soundValue("organ")));
  if (!await at(6)) return; await p.evaluate(() => setKnob(2, perfValue("slop")));
  if (!await at(7)) return; await p.evaluate(() => { S.bass = true; S.bassManual = false; setBassSound(BASSES.indexOf("sub")); });
  if (!await at(8)) return; await chord(["min","m7","9"], 69); await chord(["min","m7","9"], 62); await chord(["sus","m7"], 64);
  console.log('history', await p.evaluate(() => S.history.slice(-3)));
  if (!await at(9)) return; await p.evaluate(() => loopRec()); await p.waitForTimeout(bar * 1.2); await p.evaluate(() => loopRec()); await p.waitForTimeout(bar * 1.5);
  if (!await at(10)) return; await p.click('#leadbtn');                                  // the real button: the tutorial panel must not cover it
  if (!await at(11)) return; for (const n of [76,74,72,69,71,69,64,69,72]) { await p.evaluate(n => { keyOn(n, .8); keyOff(n); }, n); await p.waitForTimeout(60); }
  if (!await at(12)) return; await p.evaluate(() => { setKeysMode("chords"); loopStop(); drumCmd("chorus"); }); await p.waitForTimeout(bar * 1.1);
  await chord(["maj","M7"], 65); await chord(["maj","m7"], 64);
  if (!await at(13)) return; await p.evaluate(() => { drumCmd("break"); drumCmd("build"); });
  if (!await at(14)) return; await p.evaluate(() => drumCmd("end"));
  if (!await at(15, 30000)) return; console.log('reached the end');
};
await run();
await p.screenshot({path:OUT + 'songtut.png'});
console.log('errors', errs); await b.close();
