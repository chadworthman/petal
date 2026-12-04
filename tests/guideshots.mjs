// screenshots for guide.html, graphite theme: node tests/guideshots.mjs → site/img/guide/*.webp (needs cwebp)
import { chromium } from 'playwright';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { mkdtempSync } from 'fs';
import { tmpdir } from 'os';
const BASE = process.env.PETAL_URL || 'http://127.0.0.1:8791/', dir = fileURLToPath(new URL('../site/img/guide/', import.meta.url)), tmp = mkdtempSync(tmpdir() + '/petal-shots-');
const b = await chromium.launch({channel:'chrome', args:['--autoplay-policy=no-user-gesture-required', '--mute-audio']});
const p = await b.newPage({viewport:{width:1440, height:900}, deviceScaleFactor:2}); const errors = []; p.on('pageerror', e => errors.push(e.message));
await p.goto(BASE + 'app/'); await p.evaluate(() => { localStorage.clear(); sessionStorage['petal.smpnag'] = 'x'; }); await p.reload();
await p.waitForFunction(() => typeof ensureStart === 'function'); await p.evaluate(() => document.fonts.ready);
const wait = ms => p.waitForTimeout(ms);
const shot = async (name, el, width, pad = 0, to) => {   // to: crop the bottom at this element (+12px)
  const png = `${tmp}/${name}.png`;
  if (el) { const r = await p.locator(el).first().boundingBox(); if (to) { const e = await p.locator(to).first().boundingBox(); r.height = e.y + e.height + 12 - r.y; } await p.screenshot({path:png, clip:{x:r.x - pad, y:r.y - pad, width:r.width + pad * 2, height:r.height + pad * 2}}); }
  else await p.screenshot({path:png});
  execFileSync('cwebp', ['-quiet', '-q', '86', '-resize', String(width), '0', png, '-o', `${dir}${name}.webp`]);
  console.log('shot', name);
};
// rainmaker copied into the arranger, playing, a chord on the screen
await p.evaluate(async () => { ensureStart(); copyDemo(SONGS.find(s => s.name === "rainmaker")); songPop(false); arrToggle(); });
await wait(22500);   // into the first chorus
await p.evaluate(() => { $("midiname").textContent = "no device — plug in the MPK"; });
await p.evaluate(() => document.activeElement?.blur());
await shot('screen', null, 1800);
await shot('chord', '#chord', 900, 4);
await shot('knobs', '#knobs', 900, 4);
await shot('drums', '#drums', 1300, 4);
await shot('loop', '#loop', 900, 4, '#arstrip');
await shot('keys', '#keys', 1800, 4);
await p.evaluate(() => { $("keychip").click(); }); await wait(500);
await shot('keypop', '#key', 900, 0);
await p.keyboard.press('Escape'); await wait(300);
await p.evaluate(() => $("dmixbtn").click()); await wait(500);
await shot('drummix', '#dmix', 900, 0);
await p.evaluate(() => $("dmixbtn").click()); await wait(300);
await p.evaluate(() => $("mixbtn").click()); await wait(500);
await shot('mixer', '#mixpop', 900, 0);
await p.evaluate(() => $("mixbtn").click()); await wait(300);
await p.evaluate(() => $("arpop").click()); await wait(600);
await shot('arranger', '#songpop', 1600, 0);
await p.evaluate(() => { songPop(false); arrToggle(); }); await wait(400);
await p.evaluate(() => $("mapbtn").click()); await wait(600);
await shot('map', '#map .mapcard', 1600, 4);
console.log('errors', JSON.stringify(errors)); await b.close();
