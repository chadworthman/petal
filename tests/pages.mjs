// knob pages without an MPK: a click on a bank B tile keeps its page open (pinned) until Esc / click again / the knobs title
import { chromium } from 'playwright';
import { U } from './lib.mjs';
const b = await chromium.launch({channel:'chrome', args:['--autoplay-policy=no-user-gesture-required', '--mute-audio']});
const p = await b.newPage({viewport:{width:1440,height:900}}); const e = []; p.on('pageerror', x => e.push(x.message));
await p.goto(U); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.evaluate(() => ensureStart());
const fi = id => p.evaluate(id => FNS.findIndex(f => f.id === id), id);
const tile = async id => '#fn' + await fi(id);
const page = () => p.evaluate(() => curPage());
const h2 = () => p.evaluate(() => $('knobs').querySelector('h2').textContent);
const ok = (c, what) => { if (!c) console.log('FAIL', what); else console.log('ok', what); };
const esc = () => p.keyboard.press('Escape');

await p.click(await tile('bass'));
ok(await page() === 'bass', 'click bass pins the bass page');
ok(await h2() === 'knobs · bass', 'knobs title shows bass');
ok(await p.evaluate(s => $(s.slice(1)).classList.contains('pg'), await tile('bass')), 'bass tile outlined');
const mv0 = await p.evaluate(() => S.bassMove);
await p.evaluate(() => turnKnob(2, 127));
ok(await p.evaluate(() => S.bassMove) !== mv0, 'knob 3 changes bass movement');

await p.click(await tile('drums'));
ok(await page() === 'drums', 'click drums switches page');
await p.click(await tile('drums'));
ok(await page() === null, 'click drums again closes');

await p.click(await tile('bass')); await esc();
ok(await page() === null && await h2() === 'knobs · sound', 'Esc closes the page');
await p.click(await tile('bass')); await p.click('#knobs h2');
ok(await page() === null, 'knobs title click closes');

const bass0 = await p.evaluate(() => !!S.bass);
await p.click(await tile('bass'), {modifiers:['Shift']});
ok(await p.evaluate(() => !!S.bass) !== bass0 && await page() === null, 'shift-click toggles bass, no page');

// the MPK over a pin: holding another pad shows its page, letting go brings the pin back
await p.click(await tile('bass'));
const fx = await fi('fx');
await p.evaluate(n => onMidi({data:[0x99, n, 100]}), 44 + fx);
ok(await page() === 'fx', 'MPK hold fx shows fx over the pin');
await p.evaluate(n => onMidi({data:[0x89, n, 0]}), 44 + fx);
ok(await page() === 'bass', 'MPK release returns to the pinned page');

// pad layer flips away from notes: the tiles change role, the pin goes
await p.evaluate(() => setPadLayer('cc'));
ok(await page() === null, 'CC layer clears the pin');
await p.evaluate(() => setPadLayer('note'));

// pads: drums mode never pins
await p.evaluate(() => { S.padDrums = true; render(); });
await p.click(await tile('bass'));
ok(await page() === null, 'pads: drums mode does not pin');
await p.evaluate(() => { S.padDrums = false; render(); });

// Esc closes a pop-up first, then the page
await p.click(await tile('bass'));
await p.evaluate(() => { $('map').hidden = false; });
await esc();
ok(await p.evaluate(() => $('map').hidden) && await page() === 'bass', 'first Esc closes the map, page stays');
await esc();
ok(await page() === null, 'second Esc closes the page');

// a demo clears the pin
await p.click(await tile('bass'));
await p.evaluate(() => startDemo());
ok(await page() === null, 'demo start clears the pin');
await p.evaluate(() => stopDemo());

// a tutorial clears the pin (its first steps use the sound knobs)
await p.evaluate(() => { pagePin = null; pinPage('bass'); });
await p.evaluate(() => tutStart(TUT, 'tutorial'));
ok(await page() === null, 'tutorial start clears the pin');
await p.evaluate(() => tutEnd());

// switching the pads to drums clears the pin (the tile then plays a drum, so it can't close it)
await p.evaluate(() => { pagePin = null; pinPage('bass'); });
await p.evaluate(() => togglePadDrums());
ok(await page() === null, 'pads: drums clears the pin');
await p.evaluate(() => togglePadDrums());

await p.click(await tile('bass'));
await p.reload(); await p.evaluate(() => ensureStart());
ok(await page() === null, 'reload starts on sound');

console.log('errors', e); await b.close();
