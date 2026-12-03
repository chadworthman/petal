import { chromium } from 'playwright';
import { U, ROOT, OUT } from './lib.mjs';
const b=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required', '--mute-audio']});
const errs=[];const mk=async(vp)=>{const p=await b.newPage({viewport:vp});p.on('pageerror',x=>errs.push(p.url()+' '+x.message));p.on('console',m=>{if(m.type()==='error')errs.push(p.url()+' console: '+m.text())});return p;};
const p=await mk({width:1440,height:900});
await p.goto(U);await p.waitForTimeout(1500);
const tut=await p.evaluate(()=>{ensureStart();const bad=[];const chk=(name,steps)=>steps.forEach((s,i)=>(s.hl||[]).forEach(id=>{const el=document.getElementById(id);if(!el)bad.push(`${name}#${i+1} ${id} missing`);else if(!el.getClientRects().length&&!el.closest('#key,#loop'))bad.push(`${name}#${i+1} ${id} hidden`);}));
 chk('TUT',TUT);chk('SONG_TUT',SONG_TUT);SONGS.forEach(s=>{try{chk(s.name,songTut(s))}catch(e){bad.push(s.name+' '+e.message)}});
 // walk tutorial UI quickly
 tutStart(TUT,'tutorial');for(let i=0;i<TUT.length-1;i++)tutNext();const last=document.getElementById('tuttitle').textContent;tutEnd();
 tutStart(SONG_TUT,'first song');for(let i=0;i<SONG_TUT.length-1;i++)tutNext();const last2=document.getElementById('tuttitle').textContent;tutEnd();hush();
 return {bad,last,last2};});
console.log('tutorial',JSON.stringify(tut));
if(tut.bad.length) console.log('FAIL tutorial highlights missing/hidden', tut.bad.join(', '));
const g=await mk({width:1200,height:900});await g.goto(ROOT + 'guide.html');await g.waitForTimeout(500);
const links=await g.evaluate(()=>[...document.querySelectorAll('a[href^="#"]')].map(a=>a.getAttribute('href')));
const res=[];for(const h of [...new Set(links)]){await g.evaluate(h=>{location.hash=h},h);await g.waitForTimeout(60);
 res.push(await g.evaluate(h=>{const t=document.getElementById(h.slice(1));const on=document.querySelector('section.on');return t&&on&&(on===t||on.contains(t))?null:h+' -> '+(on&&on.id)+(t?'':' (no target)')},h));}
const ids=await g.evaluate(()=>{const c={};document.querySelectorAll('[id]').forEach(e=>c[e.id]=(c[e.id]||0)+1);return Object.entries(c).filter(([k,v])=>v>1)});
const ext=await g.evaluate(()=>[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')).filter(h=>!h.startsWith('#')));
console.log('guide bad anchors',res.filter(Boolean),'dup ids',ids,'ext',[...new Set(ext)]);
// the guide's own links (home, app, deep links) must answer 200
const dead=[];for(const h of [...new Set(ext)]){const u=new URL(h,ROOT+'guide.html');if(u.origin!==new URL(ROOT).origin)continue;const r=await g.request.get(u.href.split('#')[0]);if(r.status()!==200)dead.push(r.status()+' '+h);}
console.log('guide links',[...new Set(ext)].length,'dead',dead);
if(dead.length) console.log('FAIL guide links', JSON.stringify(dead));
if(res.filter(Boolean).length||ids.length) console.log('FAIL guide anchors/ids', JSON.stringify([res.filter(Boolean),ids]));
console.log('errors',errs);await b.close();
