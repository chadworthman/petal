import { chromium } from 'playwright';
import { U, OUT } from './lib.mjs';
const b = await chromium.launch({ channel: 'chrome', args:['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const p = await b.newPage({viewport:{width:1280,height:1000}});
const errs = []; p.on('pageerror', e => errs.push(e.stack));
await p.goto(U); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.evaluate(()=>ensureStart());
const m = (...d) => p.evaluate(d => onMidi({data:d}), d);
const st = () => p.evaluate(() => ({on:D.on, sec:D.sec, next:D.secNext, kind:D.kind, lanes:Object.keys(D.lanes).join(",")}));
const bar = () => p.evaluate(() => barSec() * 1000);
await p.click('#dlow');
await m(0x90,48,100); await p.waitForTimeout(500); console.log('C3 start', await st());
await m(0x90,52,100); console.log('E3 chorus queued', await st()); await p.waitForTimeout(await bar() + 200); console.log('chorus', await st());
await m(0x90,55,100); await p.waitForTimeout(await bar() + 200); console.log('break', await st());
await m(0x90,53,100); await p.waitForTimeout(await bar() + 100); console.log('fill', await st());
await m(0x90,57,100); await p.waitForTimeout(await bar() + 100); console.log('build', await st()); await p.waitForTimeout(await bar()); console.log('after build', await st());
await p.screenshot({path:OUT + 'sections.png', clip:{x:0,y:600,width:1280,height:400}});
await m(0x90,59,100); await p.waitForTimeout(2 * await bar() + 400); console.log('end → stopped', await st());
// CC layer
await m(0xB9,24,127); await m(0xB9,24,0); await p.waitForTimeout(400); console.log('CC pad 5 = verse start', await st());
await m(0xB9,20,127); await m(0xB9,20,0); console.log('CC pad 1 stop', (await st()).on);
await m(0xB9,28,127); await m(0xB9,28,0); console.log('CC B pad1 loop', await p.evaluate(() => LP.state));
await p.evaluate(() => loopClear());
// prog change
await m(0xC9,1); await p.waitForTimeout(100); console.log('PC 1 → slot 2', await p.evaluate(() => [currentSound(), S.bpm]));
await m(0xC9,12); console.log('PC 12 empty', await p.evaluate(() => $("msg").textContent));
// map tabs
await p.click('#mapbtn'); await m(0xB9,25,127); console.log('map tab after CC pad', await p.evaluate(() => mapBank));
await m(0xC9,2); console.log('map tab after PC', await p.evaluate(() => mapBank));
await p.click('#maptabs button[data-t="B"]'); console.log('tab click', await p.evaluate(() => mapBank));
await m(0x99,36,100); console.log('note pad → A', await p.evaluate(() => mapBank));
await p.click('#maptabs button[data-t="CA"]'); await p.screenshot({path:OUT + 'mapcc.png'});
console.log('errors', errs); await b.close();
