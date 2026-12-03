import { chromium } from 'playwright';
import { U, OUT } from './lib.mjs';
const b = await chromium.launch({channel:'chrome', args:['--autoplay-policy=no-user-gesture-required', '--mute-audio']});
const p = await b.newPage({viewport:{width:1440,height:900}}); const e=[]; p.on('pageerror',x=>e.push(x.message));
await p.goto(U); await p.evaluate(()=>localStorage.clear()); await p.reload(); await p.evaluate(()=>ensureStart());
for (const name of ['glass houses','rally']) {
  await p.evaluate(n=>{const sg=SONGS.find(s=>s.name===n); tutStart(songTut(sg), n);}, name);
  let end=false;
  for (let i=0;i<40;i++) { const st = await p.evaluate(()=>tut&&[tut.i, tut.steps[tut.i].t, !$('tutdo').hidden, !!tut.steps[tut.i].end]); if(!st||st[3]){console.log(name,'reached end',st&&st[0]);end=!!st;break;}
    if (st[2]) await p.click('#tutdo');
    const t0=Date.now(); while(Date.now()-t0<30000){ await p.waitForTimeout(500); if(await p.evaluate(i=>!tut||tut.i!==i, st[0])) break; }
    console.log(name, st[0], st[1].slice(0,46), (Date.now()-t0)+'ms'); }
  if(!end) console.log('FAIL', name, 'show-me tutorial did not reach its end');
  await p.evaluate(()=>{tutEnd(); if(D.on) toggleDrums(false);});
}
console.log('errors', e); await b.close();
