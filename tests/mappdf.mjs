// regenerates petal-mpk-map.pdf (printMap), site/petal-sheet.pdf (printSheet, one page) and site/petal-taktile-map.pdf (printTaktile) from the app's print views: node tests/mappdf.mjs
import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
const BASE = process.env.PETAL_URL || 'http://127.0.0.1:8791/', out = fileURLToPath(new URL('../petal-mpk-map.pdf', import.meta.url)), outKeys = fileURLToPath(new URL('../site/petal-sheet.pdf', import.meta.url)), outTak = fileURLToPath(new URL('../site/petal-taktile-map.pdf', import.meta.url));
const b = await chromium.launch({channel:'chrome', args:['--autoplay-policy=no-user-gesture-required', '--mute-audio']});
const p = await b.newPage(); const errors = []; p.on('pageerror', e => errors.push(e.message));
await p.goto(BASE + 'app/'); await p.evaluate(() => { localStorage.clear(); sessionStorage['petal.smpnag'] = 'x'; }); await p.reload();
await p.waitForFunction(() => typeof printMap === 'function');
await p.evaluate(async () => { window.print = () => {}; printMap(); await document.fonts.ready; });
await p.emulateMedia({media:'print'});
await p.pdf({path:out, format:'Letter', printBackground:true, preferCSSPageSize:true});
console.log('wrote', out);
await p.emulateMedia({media:'screen'}); await p.evaluate(() => printSheet()); await p.emulateMedia({media:'print'});
await p.pdf({path:outKeys, format:'Letter', printBackground:true, preferCSSPageSize:true}); console.log('wrote', outKeys);
await p.emulateMedia({media:'screen'}); await p.evaluate(() => printTaktile()); await p.emulateMedia({media:'print'});
await p.pdf({path:outTak, format:'Letter', printBackground:true, preferCSSPageSize:true}); console.log('wrote', outTak);
console.log('errors', JSON.stringify(errors)); await b.close();
