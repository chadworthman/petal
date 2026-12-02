import { chromium } from 'playwright';
import { U, OUT } from './lib.mjs';
const b = await chromium.launch({ channel: 'chrome' });
const all = [];
for (const [w, h] of [[1440, 900], [1920, 1080], [1280, 900]]) {
  const p = await b.newPage({viewport:{width:w, height:h}});
  const errs = []; p.on('pageerror', e => errs.push(e.stack));
  await p.goto(U); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.evaluate(()=>ensureStart());
  await p.evaluate(() => onMidi({data:[0x99,37,100]})); await p.evaluate(() => onMidi({data:[0x90,62,100]}));
  const dims = await p.evaluate(() => [document.documentElement.scrollHeight, innerHeight, document.documentElement.scrollWidth, Math.round($("keys").getBoundingClientRect().bottom)]);
  console.log(w + 'x' + h, 'pageH', dims[0], 'viewH', dims[1], 'scrollW', dims[2], 'keys bottom', dims[3]); all.push(...errs);
  await p.screenshot({path:`${OUT}w${w}.png`});
  await p.close();
}
console.log('errors', all);
await b.close();
