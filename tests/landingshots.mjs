// screenshots for the landing page (site/index.html): node tests/landingshots.mjs → site/img/{graphite,retro,b-pads,b-arr,b-drums}*.webp (needs cwebp)
// rainmaker copied into the arranger, caught on the first chord of its chorus
import { chromium } from 'playwright';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { mkdtempSync } from 'fs';
import { tmpdir } from 'os';
const BASE = process.env.PETAL_URL || 'http://127.0.0.1:8791/', dir = fileURLToPath(new URL('../site/img/', import.meta.url)), tmp = mkdtempSync(tmpdir() + '/petal-land-');
const b = await chromium.launch({channel:'chrome', args:['--autoplay-policy=no-user-gesture-required', '--mute-audio']});
const errors = [];
const webp = (png, name, widths) => widths.forEach(([w, suf]) => { execFileSync('cwebp', ['-quiet', '-q', '86', '-resize', String(w), '0', png, '-o', `${dir}${name}${suf}.webp`]); console.log('wrote', name + suf, w); });
const open = async width => {
  const p = await b.newPage({viewport:{width, height:width === 1440 ? 815 : 1000}, deviceScaleFactor:width === 1440 ? 5 / 3 : 2});   // wide: 1440 css px → 2400 px p.on('pageerror', e => errors.push(e.message));
  await p.goto(BASE + 'app/'); await p.evaluate(() => { localStorage.clear(); sessionStorage['petal.smpnag'] = 'x'; }); await p.reload();
  await p.waitForFunction(() => typeof ensureStart === 'function'); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => { ensureStart(); copyDemo(SONGS.find(s => s.name === "rainmaker")); songPop(false); arrToggle(); });
  await p.waitForFunction(() => AR.on && S.arr[AR.blk]?.s === "chorus" && AR.bb === 0 && /Gm/.test($("name").textContent), null, {timeout:60000, polling:50});
  await p.waitForTimeout(1200);
  await p.evaluate(() => { $("midiname").textContent = "no device — plug in the MPK"; document.activeElement?.blur(); });
  return p;
};
const union = async (p, ...sel) => { const r = await Promise.all(sel.map(s => p.locator(s).first().boundingBox()));
  const x = Math.min(...r.map(a => a.x)), y = Math.min(...r.map(a => a.y)), x2 = Math.max(...r.map(a => a.x + a.width)), y2 = Math.max(...r.map(a => a.y + a.height));
  return {x, y, width:x2 - x, height:y2 - y}; };
// wide: the hero in both themes, the drums card, the arranger
const p = await open(1440);
await p.screenshot({path:`${tmp}/graphite.png`, clip:{x:0, y:0, width:1440, height:814.2}});
await p.evaluate(() => setTheme("retro")); await p.waitForTimeout(400);
await p.screenshot({path:`${tmp}/retro.png`, clip:{x:0, y:0, width:1440, height:814.2}});
await p.evaluate(() => setTheme("graphite")); await p.waitForTimeout(400);
await p.screenshot({path:`${tmp}/drums.png`, clip:await union(p, '#drums')});
await p.evaluate(() => $("arpop").click()); await p.waitForTimeout(600);
{ const pop = await union(p, '#songpop'), blk = await p.$$eval('#sgline .sgblk', bs => bs.slice(0, 4).map(b => { const r = b.getBoundingClientRect(); return [r.right, r.bottom]; }));   // the first four blocks: readable at card size
  await p.screenshot({path:`${tmp}/arr.png`, clip:{x:pop.x, y:pop.y, width:Math.max(...blk.map(b => b[0])) + 6 - pop.x, height:Math.max(...blk.map(b => b[1])) + 5 - pop.y}}); }
await p.close();
// narrow: the chord display stacked over the pads
const n = await open(760);
await n.screenshot({path:`${tmp}/pads.png`, clip:await union(n, '#chord', '#pads')});
await n.close();
webp(`${tmp}/graphite.png`, 'graphite', [[2400, ''], [1200, '-1200'], [800, '-800']]);
webp(`${tmp}/retro.png`, 'retro', [[2400, ''], [1200, '-1200'], [800, '-800']]);
webp(`${tmp}/pads.png`, 'b-pads', [[770, ''], [385, '-sm']]);
webp(`${tmp}/arr.png`, 'b-arr', [[1530, ''], [765, '-sm']]);
// phone: pocket petal playing the demo
const ph = await b.newPage({viewport:{width:390, height:844}, deviceScaleFactor:3, isMobile:true, hasTouch:true}); ph.on('pageerror', e => errors.push(e.message));
await ph.goto(BASE + 'app/'); await ph.evaluate(() => { localStorage.clear(); sessionStorage['petal.smpnag'] = 'x'; }); await ph.reload();
await ph.waitForFunction(() => typeof ensureStart === 'function'); await ph.evaluate(() => document.fonts.ready);
await ph.evaluate(() => $("ldemo").click());
await ph.waitForFunction(() => /Gm/.test($("name").textContent), null, {timeout:60000, polling:50});
await ph.waitForFunction(() => S.keys.length && /Gm/.test($("name").textContent), null, {timeout:60000, polling:20}); await ph.evaluate(() => { document.activeElement?.blur(); document.querySelectorAll(".dhint").forEach(e => e.classList.remove("dhint")); $("pop").hidden = true; });   // no demo callout in the shot await ph.waitForTimeout(600);
await ph.screenshot({path:`${tmp}/phone.png`, clip:{x:0, y:0, width:390, height:664.4}});
await ph.close();
webp(`${tmp}/phone.png`, 'phone', [[587, '']]);
webp(`${tmp}/drums.png`, 'b-drums', [[860, ''], [430, '-sm']]);
console.log('errors', JSON.stringify(errors)); await b.close();
