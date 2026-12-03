import { chromium } from 'playwright';
import { U, OUT } from './lib.mjs';
const b = await chromium.launch({ channel: 'chrome', args:['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const p = await b.newPage({viewport:{width:1440,height:900}});
const errs = []; p.on('pageerror', e => errs.push(e.stack));
await p.goto(U); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.evaluate(()=>ensureStart());
// manual lead
await p.click('#leadbtn'); await p.evaluate(() => { onMidi({data:[0x90,69,100]}); onMidi({data:[0x90,72,100]}); });
console.log('lead held', await p.evaluate(() => [S.lead, LEAD.held, $("name").textContent, S.active]));
await p.evaluate(() => { onMidi({data:[0x80,72,0]}); }); console.log('after release', await p.evaluate(() => [LEAD.held, $("name").textContent]));
await p.evaluate(() => onMidi({data:[0x80,69,0]})); await p.click('#leadbtn');
// demo
await p.click('#demobtn'); await p.keyboard.press('Enter');
await p.waitForTimeout(240/76*6.6*1000);
console.log('demo lead', await p.evaluate(() => [S.lead, LEAD.held, $("name").textContent, LP.state, $("pop").textContent]));
await p.screenshot({path:OUT + 'lead.png'});
await p.waitForTimeout(240/76*7*1000); console.log('chorus', await p.evaluate(() => [S.lead, LEAD.held, chordName(S.root, S.q, S.ext), D.sec, LP.state]));
// scratch lane density over the run so far
await p.keyboard.press('Escape'); console.log('restored', await p.evaluate(() => [demo, S.lead]));
console.log('errors', errs); await b.close();
