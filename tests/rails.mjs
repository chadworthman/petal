// side rails: on wide screens every knob page sits beside the app, live
import { chromium } from 'playwright';
import { U, OUT } from './lib.mjs';
const b = await chromium.launch({channel:'chrome', args:['--autoplay-policy=no-user-gesture-required', '--mute-audio']});
const p = await b.newPage({viewport:{width:2560,height:1440}}); const e = []; p.on('pageerror', x => e.push(x.message));
await p.goto(U); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.evaluate(() => ensureStart());
const ok = (c, what) => console.log(c ? 'ok' : 'FAIL', what);
const rails = () => p.evaluate(() => document.body.classList.contains('rails'));
const fi = id => p.evaluate(id => FNS.findIndex(f => f.id === id), id);

ok(await rails(), 'rails on at 2560');
const ids = await p.evaluate(() => ['railL', 'railR'].map(r => [...document.querySelectorAll('#' + r + ' .rp')].map(x => x.id).join(',')));
ok(ids[0] === 'rp-key,rp-bass,rp-lead,rp-drums', 'left rail pages ' + ids[0]);
ok(ids[1] === 'rp-fx,rp-mix,rp-loop,rp-song', 'right rail pages ' + ids[1]);
ok(await p.evaluate(() => [...document.querySelectorAll('.rp')].every(x => x.querySelectorAll('.rk').length === 8)), 'eight knobs per page');
ok(await p.evaluate(() => { const m = $('main').getBoundingClientRect(), l = $('railL').getBoundingClientRect(), r = $('railR').getBoundingClientRect();
  return l.width > 0 && l.right <= m.left && r.left >= m.right && l.left >= 0 && r.right <= innerWidth; }), 'rails sit beside the app, on screen');

const mv0 = await p.evaluate(() => S.bassMove);
const bx = await p.locator('#rk-bass-2 svg').boundingBox();
await p.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await p.mouse.wheel(0, -100); await p.waitForTimeout(100);
ok(await p.evaluate(() => S.bassMove) !== mv0, 'wheel on rail bass movement changes it');
ok(await p.evaluate(() => $('rk-bass-2').querySelector('b').textContent.startsWith(PAGES.bass.slots[2].fmt())), 'rail value text follows');

const vol0 = await p.evaluate(() => +$('vol').value);
const vx = await p.locator('#rk-mix-7 svg').boundingBox();
await p.mouse.move(vx.x + vx.width / 2, vx.y + vx.height / 2); await p.mouse.down();
await p.mouse.move(vx.x + vx.width / 2, vx.y + vx.height / 2 - 60, {steps:6}); await p.mouse.up();
ok(await p.evaluate(() => +$('vol').value) !== vol0, 'drag on master changes the volume');

const d0 = await p.evaluate(() => !!D.on);
await p.click('#rk-drums-0 svg');
ok(await p.evaluate(() => !!D.on) !== d0, 'click drums play toggles');
await p.click('#rk-drums-0 svg');
ok(await p.evaluate(() => !!D.on) === d0, 'click again toggles back');
ok(await p.evaluate(() => $('rk-key-7').classList.contains('none')), 'empty slot dimmed');

await p.click('#fn' + await fi('bass'));
ok(await p.evaluate(() => curPage()) === null && await p.evaluate(() => $('knobs').querySelector('h2').textContent) === 'knobs · sound', 'tile click keeps knobs on sound');
ok(await p.evaluate(() => $('rp-bass').classList.contains('flash')), 'tile click flashes the rail page');

const fx = await fi('fx');
await p.evaluate(n => onMidi({data:[0x99, n, 100]}), 44 + fx);
ok(await p.evaluate(() => $('rp-fx').classList.contains('on')), 'MPK hold fx outlines its rail page');
await p.screenshot({path: OUT + 'rails.png'});
await p.evaluate(n => onMidi({data:[0x89, n, 0]}), 44 + fx);
ok(!await p.evaluate(() => $('rp-fx').classList.contains('on')), 'release clears the outline');

// presets don't carry the rails switch (a device preference)
await p.evaluate(() => applyPreset({...presetOf(), rails:false}));
ok(await rails() && await p.evaluate(() => S.rails) !== false, 'a preset does not turn rails off');
ok(!('rails' in await p.evaluate(() => presetOf())), 'presets leave rails out');

// one wheel notch on song "next" queues one command
await p.evaluate(() => { if (D.on) toggleDrums(false); window._cmds = []; const o = drumCmd; window.drumCmd = drumCmd = c => { _cmds.push(c); return o(c); }; });
const nx = await p.locator('#rk-song-3 svg').boundingBox();
await p.mouse.move(nx.x + nx.width / 2, nx.y + nx.height / 2); await p.mouse.wheel(0, -100); await p.waitForTimeout(150);
const cmds = await p.evaluate(() => _cmds);
ok(cmds.length === 1, 'one notch, one command: ' + JSON.stringify(cmds));
await p.evaluate(() => { if (D.on) toggleDrums(false); });

await p.click('#morebtn'); await p.click('#railbtn');
ok(!await rails() && await p.evaluate(() => $('railbtn').textContent) === 'knob rails: off', 'switch turns rails off');
await p.reload(); await p.evaluate(() => ensureStart());
ok(!await rails(), 'off survives a reload');
await p.click('#morebtn'); await p.click('#railbtn');
ok(await rails(), 'switch turns rails back on');

await p.setViewportSize({width:1440, height:900}); await p.waitForTimeout(100);
ok(!await rails(), 'no rails at 1440');
await p.click('#fn' + await fi('bass'));
ok(await p.evaluate(() => curPage()) === 'bass', 'pinned at 1440');
await p.setViewportSize({width:2560, height:1440}); await p.waitForTimeout(100);
ok(await rails() && await p.evaluate(() => curPage()) === null, 'growing into rails clears the pin');
await p.setViewportSize({width:2300, height:1300}); await p.waitForTimeout(100);
ok(!await rails(), 'no rails at 2300');

console.log('errors', e); await b.close();
