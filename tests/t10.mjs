import { chromium } from 'playwright';
import { U, OUT } from './lib.mjs';
const b = await chromium.launch({ channel: 'chrome', args:['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const p = await b.newPage({viewport:{width:1280,height:900}});
const errs = []; p.on('pageerror', e => errs.push(e.stack)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto(U); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.evaluate(()=>ensureStart());
const m = (...d) => p.evaluate(d => onMidi({data:d}), d);
// drum pads
await p.keyboard.press('/');
console.log('pad labels', await p.evaluate(() => [...document.querySelectorAll('#padgrid .pad')].map(e => e.textContent).join(","), ), await p.evaluate(() => $("fn0").textContent));
const hits = await p.evaluate(async () => { let n = 0; const o = drumHit; window.drumHit = (...a) => { n++; return o(...a); }; return 0; });
await m(0x99,36,90); await m(0x99,44,60); await p.waitForTimeout(400);
console.log('pads did not make chords', await p.evaluate(() => [S.pads.size, S.active]));
await m(0x90,62,100); await p.waitForTimeout(200); console.log('key still plays chord', await p.evaluate(() => chordName(S.root, S.q, S.ext)));
await m(0x80,62,0); await p.keyboard.press('/');
// dropdown
await p.selectOption('#dpick', '6'); console.log('dropdown', await p.evaluate(() => BEATS[S.beat].name), await p.evaluate(() => $("dname").textContent));
// demo pops: run first two sections quickly
await p.click('#demobtn'); await p.locator('.drow', {hasText:'feature tour'}).click(); await p.waitForTimeout(800);
console.log('demo pop', await p.evaluate(() => [$("pop").hidden, $("pop").textContent.slice(0, 40), document.querySelector(".dhint")?.id, D.on, BEATS[S.beat].name]));
await p.screenshot({path:OUT + 'demopop.png'});
await p.waitForTimeout(5200); console.log('pop 2', await p.evaluate(() => [$("pop").textContent.slice(0, 40), document.querySelector(".dhint")?.id]));
await p.screenshot({path:OUT + 'demopop2.png'});
await p.click('#demobtn'); console.log('demo stopped', await p.evaluate(() => [demo, D.on, $("pop").hidden, S.bpm]));
// print sheet
await p.evaluate(() => { window.print = () => {}; printMap(); });
await p.emulateMedia({media:'print'}); await p.setViewportSize({width:1123, height:794});
await p.screenshot({path:OUT + 'printmap.png', fullPage:true});
await p.pdf({path:OUT + 'mpk-map.pdf', landscape:true, printBackground:true});
console.log('errors', errs); await b.close();
