import { chromium } from 'playwright';
import { U, OUT } from './lib.mjs';
const b=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required', '--mute-audio']});
const all=[];
const sizes=[['phone-lite-portrait',390,844,'phone'],['phone-lite-landscape',844,390,'phone'],['ipad-trim-landscape',1180,820,'ipad'],['ipad-trim-portrait',820,1180,'ipad'],['desktop',1440,900,'desk'],['phone-lite-safari',390,664,'phone'],['phone-lite-landscape-safari',844,340,'phone']];
for (const [n,w,h,kind] of sizes){
 const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:kind!=='desk',isMobile:kind==='phone'});
 const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.stack.split('\n').slice(0,2).join(' ')));p.on('console',m=>{if(m.type()==='error')e.push('console: '+m.text())});
 if(kind!=='desk') await p.addInitScript(()=>{Object.defineProperty(Navigator.prototype,'requestMIDIAccess',{get:()=>undefined});const mm=window.matchMedia;window.matchMedia=q=>q.includes('hover:none')?{matches:true,addListener(){},addEventListener(){}}:mm.call(window,q);});
 await p.addInitScript(()=>{Element.prototype.setPointerCapture=function(){}});await p.goto(U);await p.waitForTimeout(1000);
 await p.evaluate(()=>ensureStart());
 // tap pad (min) + key E4 via real touch-ish pointer events
 const pad = await p.$('#pad5'), key = await p.$('#kb .wk:nth-of-type(3)');
 let chord=null;
 if (kind!=='desk' && pad && key && await pad.isVisible()) {
   const pb=await pad.boundingBox(), kb=await key.boundingBox();
   await p.evaluate(([pb,kb])=>{const fire=(el,t,x,y,id)=>el.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:id,clientX:x,clientY:y,pointerType:'touch',isPrimary:id===1}));
     const pe=document.elementFromPoint(pb.x+pb.width/2,pb.y+pb.height/2), ke=document.elementFromPoint(kb.x+kb.width/2,kb.y+kb.height*.85);
     window.__t=[pe.id||pe.className,ke.className]; fire(pe,'pointerdown',0,0,1); fire(ke,'pointerdown',0,0,2);},[pb,kb]);
   await p.waitForTimeout(250);
   chord=await p.evaluate(()=>({active:S.active,name:document.getElementById('name').textContent,hit:window.__t}));
   await p.screenshot({path:`${OUT}${n}.png`});
   await p.evaluate(()=>{for(const id of ['pad5']){document.getElementById(id).onpointerup()} Object.values(keyEls).forEach(k=>k.onpointerup&&k.onpointerup());});
 }
 const m=await p.evaluate(()=>({cls:document.documentElement.className,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,ih:innerHeight,
   liteBottom:document.getElementById('lite')?Math.round(document.getElementById('lite').getBoundingClientRect().bottom):0,
   keys:document.querySelectorAll('#kb .wk').length,
   hidden:['mapbtn','ctrlpick','knobmode','kbhelp','stickbtn','helpmap'].filter(id=>document.getElementById(id)&&getComputedStyle(document.getElementById(id)).display==='none')}));
 if(kind==='phone'){ // drums + demo
   await p.click('#ldrum'); await p.waitForTimeout(1200); m.drums=await p.evaluate(()=>[D.on,document.getElementById('ldrum').textContent,document.getElementById('lbeat').textContent]);
   await p.click('#ldnext'); await p.waitForTimeout(200); m.beat2=await p.evaluate(()=>document.getElementById('lbeat').textContent);
   await p.click('#ldrum'); await p.click('#ldemo'); await p.waitForTimeout(3500); m.demo=await p.evaluate(()=>[!!demo,demoName,document.getElementById('ldemo').textContent,document.getElementById('name').textContent]);
   await p.screenshot({path:`${OUT}${n}-demo.png`});
   await p.click('#ldemo'); await p.waitForTimeout(300); m.demoStopped=await p.evaluate(()=>!demo);
   await p.selectOption('#lkey','9min'); m.key=await p.evaluate(()=>[S.tonic,S.mode,S.lock]);
   await p.click('#phoneok'); await p.waitForTimeout(400); m.full=await p.evaluate(()=>[document.documentElement.className,getComputedStyle(document.querySelector('main')).display,document.querySelectorAll('#kb .wk').length,document.getElementById('padgrid').parentElement.id]);
   await p.screenshot({path:`${OUT}${n}-full.png`});
   await p.click('#liteback'); await p.waitForTimeout(300); m.back=await p.evaluate(()=>[document.documentElement.className,document.getElementById('padgrid').parentElement.id]);
   await p.evaluate(()=>localStorage.clear());
 }
 if(kind!=='phone' && !chord) await p.screenshot({path:`${OUT}${n}.png`});
 const ar=e.filter(x=>x.includes('AR is not')).length;console.log(n,JSON.stringify(m),JSON.stringify(chord),'AR errs:'+ar,[...new Set(e.filter(x=>!x.includes('AR is not')))]);all.push(...new Set(e.filter(x=>!x.includes('AR is not'))).values());await c.close();}
console.log('errors', all);
await b.close();
