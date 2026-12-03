import { chromium } from 'playwright';
import { U, OUT } from './lib.mjs';
const b = await chromium.launch({ channel: 'chrome', args:['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const p = await b.newPage({viewport:{width:1440,height:900}});
const errs = []; p.on('pageerror', e => errs.push(e.stack));
await p.goto(U); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.evaluate(()=>ensureStart());
// manual split
await p.click('#leadbtn'); await p.click('#leadbtn'); console.log('mode', await p.evaluate(() => [$("leadbtn").textContent, S.lock]));
await p.evaluate(() => { onMidi({data:[0x90,50,100]}); onMidi({data:[0x90,76,100]}); });
console.log('split both hands', await p.evaluate(() => [chordName(S.root, S.q, S.ext), LEAD.held.map(noteName)]));
await p.evaluate(() => { onMidi({data:[0x80,50,0]}); onMidi({data:[0x80,76,0]}); }); await p.click('#leadbtn');
console.log('back', await p.evaluate(() => [$("leadbtn").textContent]));
// a demo with a looped live lead
await p.click('#demobtn'); await p.locator('.drow', {hasText:'bristol rain'}).click();
const log = []; const bar = 240 / 70; await p.waitForTimeout(300);
for (let i = 0; i < 18; i++) { log.push(await p.evaluate(() => demo ? `${chordName(S.root, S.q, S.ext) || "-"}/${LEAD.held.map(noteName).join("") || "·"}${S.keys.length > 1 ? "!" : ""}` : "done")); await p.waitForTimeout(bar * 1000); }
console.log(log.join("  "));
await p.keyboard.press('Escape'); console.log('restored', await p.evaluate(() => [demo, S.split, S.lock, LEAD.held.length]));
console.log('errors', errs); await b.close();
