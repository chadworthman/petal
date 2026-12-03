import { chromium } from 'playwright';
import { U, OUT } from './lib.mjs';
const b = await chromium.launch({ channel: 'chrome', args:['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const p = await b.newPage({viewport:{width:1280,height:1000}});
const errs = []; p.on('pageerror', e => errs.push('PAGE ' + e.stack)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto(U); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.evaluate(()=>ensureStart());
const m = (...d) => p.evaluate(d => onMidi({data:d}), d);
const rms = ms => p.evaluate(ms => new Promise(r => { const a = A.ctx.createAnalyser(); a.fftSize = 2048; A.drumBus.connect(a); const buf = new Float32Array(2048); let s = 0, n = 0; const t = setInterval(() => { a.getFloatTimeDomainData(buf); for (const x of buf) { s += x * x; n++; } }, 20); setTimeout(() => { clearInterval(t); r(Math.sqrt(s / n).toFixed(4)); }, ms); }), ms);
// drums
await p.keyboard.press('Enter'); await p.waitForTimeout(400);
console.log('drums on', await p.evaluate(() => D.on), 'samples', await p.evaluate(() => Object.keys(D.buf).length), 'rms', await rms(1500));
console.log('lane lengths ok', await p.evaluate(() => BEATS.every(b => Object.values(b.lanes).every(l => l.length === (b.len || 16)) && Object.keys(b.lanes).every(k => DI[k]))));
for (let i = 0; i < 12; i++) { await p.evaluate(i => selectBeat(i), i); await p.waitForTimeout(i===0?50:50); }
await p.evaluate(() => { S.beat = 0; D.pending = null; }); 
// chord + stick arp
await m(0x99,37,100); await m(0x90,62,100); await p.waitForTimeout(300);
console.log('chord', await p.evaluate(() => [S.active, S.playing.size]));
await p.click('#stickbtn');
await m(0xE0, 0, 120); await p.waitForTimeout(500);
console.log('stick right', await p.evaluate(() => [perf(), S.jarp?.div, S.playing.size, document.querySelector('#knob2 .kv').textContent]));
await m(0xE0, 0, 64); await p.waitForTimeout(300);
console.log('stick centre', await p.evaluate(() => [perf(), S.playing.size]));
await m(0xE0, 0, 10); await p.waitForTimeout(300);
console.log('stick left', await p.evaluate(() => [perf(), S.jarp?.div]));
await m(0xE0, 0, 64);
// loop: record 1 bar (drums on)
await p.click('#lprec'); await p.waitForTimeout(2600); await p.click('#lprec'); await p.waitForTimeout(3200);
console.log('loop', await p.evaluate(() => [LP.state, LP.layers.length, LP.len.toFixed(2), barSec().toFixed(2), $("lpinfo").textContent]));
await p.click('#lprec'); await p.waitForTimeout(5500);
console.log('overdub', await p.evaluate(() => [LP.state, LP.layers.length]));
await m(0x89,37,0); await m(0x80,62,0);
// low keys drums
await p.click('#dlow'); await m(0x90,50,100); await p.waitForTimeout(200);
console.log('low key D3 → beat', await p.evaluate(() => [D.pending ?? S.beat, BEATS[D.pending ?? S.beat].name]));
await m(0x90,36,100); await p.waitForTimeout(100);
// basses: levels
const lv = await p.evaluate(async () => {
  const out = {}; toggleDrums(false); loopClear();
  const an = A.ctx.createAnalyser(); an.fftSize = 2048; A.bassBus.connect(an); const buf = new Float32Array(2048);
  for (const bname of BASSES) {
    const v = startVoice(40, A.ctx.currentTime + .01, .8, "b:" + bname);
    await new Promise(r => setTimeout(r, 120)); let s = 0, n = 0;
    for (let k = 0; k < 10; k++) { an.getFloatTimeDomainData(buf); for (const x of buf) { s += x*x; n++; } await new Promise(r => setTimeout(r, 30)); }
    stopVoice(v, A.ctx.currentTime, .02); await new Promise(r => setTimeout(r, 250)); out[bname] = +Math.sqrt(s/n).toFixed(4);
  }
  return out;
});
console.log('bass rms', JSON.stringify(lv));
await p.evaluate(() => { $("mapbtn").click(); });
await p.waitForTimeout(200); await p.screenshot({path:OUT + 'map.png'});
await p.evaluate(() => { $("map").hidden = true; });
await m(0x99,41,100); await m(0x99,36,100); await m(0x90,62,100); await p.keyboard.press('Enter'); await p.waitForTimeout(700);
await p.screenshot({path:OUT + 'desk.png', fullPage:true});
console.log('errors', errs);
const ph = await b.newPage({viewport:{width:390,height:844}, deviceScaleFactor:2});
await ph.goto(U); await ph.evaluate(()=>ensureStart());
console.log('phone keys', await ph.evaluate(() => Object.keys(keyEls).length + ' ' + $("kboct").textContent + ' scrollW ' + document.documentElement.scrollWidth));
await ph.screenshot({path:OUT + 'phone.png', fullPage:true});
await b.close();
