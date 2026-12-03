import { chromium } from 'playwright';
import { U, OUT } from './lib.mjs';
const b=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required', '--mute-audio']});const p=await b.newPage({viewport:{width:1512,height:855}});const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto(U);await p.waitForTimeout(900);
const r=await p.evaluate(async()=>{ensureStart();const w=ms=>new Promise(r=>setTimeout(r,ms));await w(300);const bad=[],ok=[];
 for(let n=36;n<=96;n++){onMidi({data:[0x90,n,100]});await w(30);const a=!!S.active;const nm=$('chord').innerText.split('\n')[1];(a?ok:bad).push(n);onMidi({data:[0x80,n,0]});await w(20);}
 const kb=[...document.querySelectorAll('#kb [data-n], #kb .wk, #kb .bk')].length;
 return {ok:ok.length,bad,kbKeys:kb,lowDrums:S.lowDrums,split:S.split,keys:S.keys,lock:S.lock,mode:S.mode,KB:[KB_LO,KB_HI]};});
console.log(JSON.stringify(r));
// on-screen keys: click each and see if a note sounds
const res=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const out=[];for(const el of document.querySelectorAll('#kb .wk, #kb .bk')){const r=el.getBoundingClientRect();out.push([el.dataset.n||'', Math.round(r.left), Math.round(r.width), getComputedStyle(el).pointerEvents]);}return out.slice(0,40);});
console.log(JSON.stringify(res));
console.log('errors', e);
await b.close();
