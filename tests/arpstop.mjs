// every pattern / arp note gets its note-off: hold an arp chord for 4 s, then no voice may be left unstopped
import { chromium } from 'playwright';
const URL = (process.env.PETAL_URL || 'http://127.0.0.1:8791/') + 'app/';
const b = await chromium.launch({channel:'chrome', args:['--autoplay-policy=no-user-gesture-required', '--mute-audio']}); const p = await b.newPage(); const errors = []; p.on('pageerror', e => errors.push(e.message));
await p.goto(URL); await p.evaluate(() => { localStorage.clear(); sessionStorage['petal.smpnag'] = 'x'; }); await p.reload(); await p.waitForFunction(() => typeof ensureStart === 'function');
for (const perf of ['up', 'pump']) {
  const left = await p.evaluate(async perf => { ensureStart(); const V = new Set(), sv = startVoice, st = stopVoice;
    window.startVoice = startVoice = (...a) => { const x = sv(...a); if (x) V.add(x); return x; }; window.stopVoice = stopVoice = (x, ...a) => { V.delete(x); return st(x, ...a); };
    setKnobBy("perform", perf); padOn(5); onMidi({data:[0x90, 57, 100]}); await new Promise(r => setTimeout(r, 4000)); onMidi({data:[0x80, 57, 0]}); padOff(5);
    await new Promise(r => setTimeout(r, 1500)); window.startVoice = startVoice = sv; window.stopVoice = stopVoice = st; return V.size; }, perf);
  console.log(perf, 'unstopped', left); if (left > 0) console.log(`FAIL ${perf}: ${left} notes never stopped`);
}
console.log('errors', JSON.stringify(errors)); await b.close();
