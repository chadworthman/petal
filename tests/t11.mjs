import { chromium } from 'playwright';
import { U, OUT } from './lib.mjs';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({viewport:{width:1280,height:900}});
const errs = []; p.on('pageerror', e => errs.push(e.stack));
await p.goto(U); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.evaluate(()=>ensureStart());
for (const i of [2, 6, 9]) { await p.evaluate(i => selectBeat(i), i); await p.click('#dfav'); }
await p.click('#dfavonly');
const seen = []; for (let k = 0; k < 4; k++) { await p.click('#dnext'); seen.push(await p.evaluate(() => BEATS[S.beat].name)); }
console.log('next cycles favs', seen.join(" → "));
console.log('dropdown', await p.evaluate(() => [...$("dpick").options].map(o => o.textContent.slice(0, 16))));
await p.reload(); await p.evaluate(()=>ensureStart()); console.log('persisted', await p.evaluate(() => [S.favBeats, S.favOnly]));
await p.screenshot({path:OUT + 'favs.png', clip:{x:80,y:640,width:660,height:120}});
console.log('errors', errs); await b.close();
