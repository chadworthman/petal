// MPK mini IV profile: detection, one port plays, transport + encoder, knobs that don't jump, mod wheel, learn: node tests/mini4.mjs
import { chromium } from 'playwright';
import { U } from './lib.mjs';
const b = await chromium.launch({channel:'chrome', args:['--autoplay-policy=no-user-gesture-required', '--mute-audio']});
const p = await b.newPage({viewport:{width:1512, height:855}}); const errors = []; p.on('pageerror', x => errors.push(x.message));
await p.goto(U);
// an old save from when the IV shared the mini 3's profile
await p.evaluate(() => { localStorage.clear(); sessionStorage['petal.smpnag'] = 'x'; localStorage['petal.ctrl'] = "MPK mini 3 / IV / Plus"; localStorage['petal.map2'] = JSON.stringify({...DEFAULT_MAP(), profile:"MPK mini 3 / IV / Plus"}); });
await p.reload(); await p.waitForTimeout(900);
const r = await p.evaluate(async () => {
  const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
  const N = "MPK mini IV ", [MID, DAW, PLUG, SW] = ["MIDI Port", "DAW Port", "Plugin Port", "Software Control Port"].map(n => ({name:N + n}));
  const send = (port, ...data) => onMidi({data, currentTarget:port}), both = (...d) => { send(MID, ...d); send(PLUG, ...d); };
  ensureStart(); await w(300);
  out.migrated = [localStorage["petal.ctrl"] ?? null, MAP.profile];
  { const m = DEFAULT_MAP(); out.def = [m.knobs['*:24'], m.knobs['*:70']]; const keep = MAP; MAP = m; drawMap(); out.defMap = $('maptitle').textContent + ' ' + !!$('mwp'); MAP = profileMap('MPK mini 3 / Plus'); drawMap(); out.map3 = $('maptitle').textContent + ' ' + !!$('mball'); MAP = keep; }
  autoController(["MPK mini 3"]); out.three = MAP.profile;
  autoController([MID, DAW, PLUG, SW].map(x => x.name)); out.profile = MAP.profile;
  out.win = ["MPK mini IV", "MIDIIN2 (MPK mini IV)", "MIDIIN3 (MPK mini IV)", "MPK mini 3"].map(m4Port);
  // each hit lands once
  let downs = 0; const kd = FNS[2].down; FNS[2].down = (...a) => { downs++; return kd(...a); };
  both(0x99, 46, 100); both(0x89, 46, 0); out.downs = downs; FNS[2].down = kd;
  both(0x99, 40, 100); out.held = [...S.pads]; both(0x89, 40, 0); out.freed = S.pads.size;
  send(PLUG, 0x90, 60, 90); out.plugNote = !!S.active; send(PLUG, 0x80, 60, 0);
  // knobs: the first touch is silent, then petal's value moves without a jump, and both ends are reachable
  const sp = KI("space"), cc = 24 + sp; setKnob(sp, 100);
  both(0xB0, cc, 20); out.touch = KNOBS[sp].v; both(0xB0, cc, 21); out.nudge = KNOBS[sp].v;
  for (let v = 22; v < 128; v++) both(0xB0, cc, v); out.top = KNOBS[sp].v;
  setKnob(sp, 60); both(0xB0, cc, 126); out.down1 = KNOBS[sp].v; for (let v = 125; v >= 0; v--) both(0xB0, cc, v); out.bottom = KNOBS[sp].v; out.mode = S.knobMode;
  // stepped page slots get through all their values
  pinPage("song"); both(0xB0, 26, 0); const seen = new Set(); for (let v = 1; v < 128; v++) { both(0xB0, 26, v); seen.add(Math.round(knobVal(2))); } out.steps = seen.size; pinPage(null);
  await toggleDrums(false);   // the song page can start them
  // transport and encoder
  out.d0 = D.on; send(DAW, 0xB0, 76, 127); await w(900); out.d1 = D.on; send(DAW, 0xB0, 76, 127); await w(300); out.d2 = D.on;
  send(PLUG, 0xB0, 13, 127); send(PLUG, 0xB0, 13, 0); await w(900); out.d3 = D.on; await toggleDrums(false);
  send(DAW, 0xB0, 78, 127); await w(100); out.dubEmpty = LP.state;
  send(DAW, 0xB0, 77, 127); await w(400); out.rec = LP.state; send(DAW, 0xB0, 77, 127); await w(900); out.play = LP.state;
  send(DAW, 0xB0, 74, 127); await w(100); out.stop = LP.state;
  send(DAW, 0xB0, 78, 127); await w(200); out.dub = LP.state; await w(1500);
  out.layers = LP.layers.length; send(DAW, 0xB0, 73, 127); out.undone = LP.layers.length; loopClear();
  const b0 = D.pending ?? S.beat; send(PLUG, 0xB0, 81, 127); send(PLUG, 0xB0, 81, 0); const b1 = D.pending ?? S.beat; send(PLUG, 0xB0, 80, 127); out.beat = [b0 !== b1, b0 === (D.pending ?? S.beat)];
  setKnob(KI("sound"), soundValue(SOUNDS[3])); for (let i = 0; i < 3; i++) send(PLUG, 0xB0, 14, 1); out.sndWait = SOUNDS.indexOf(currentSound()); await w(300); out.snd = SOUNDS.indexOf(currentSound());
  send(PLUG, 0xB0, 14, 127); await w(300); out.sndBack = SOUNDS.indexOf(currentSound());
  // arp mode: the mod wheel stays vibrato, the pitch wheel arps
  S.stick = true; stickY = 0; stickX = 0; send(MID, 0xB0, 1, 127); out.stickY = stickY; send(MID, 0xE0, 127, 127); out.stickX = stickX; send(MID, 0xE0, 0, 64); send(MID, 0xB0, 1, 0); S.stick = false;
  learnTargets = LEARN_MPK(); out.learn = [learnTargets.length, learnTargets.some(t => t.kind === "stick")];
  setController("MPK mini 3 / Plus"); onMidi({data:[0xB0, 70, 33], currentTarget:{name:"MPK mini 3"}}); out.k3 = KNOBS[0].v; out.learn3 = LEARN_MPK().some(t => t.kind === "stick");
  return out;
});
console.log(JSON.stringify(r));
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) console.log('FAIL', m, 'got', JSON.stringify(a)); };
eq(r.migrated, [null, 'MPK mini 3 / Plus'], 'old shared profile goes back to auto');
eq(r.three, 'MPK mini 3 / Plus', 'mini 3 keeps its profile'); eq(r.profile, 'MPK mini IV', 'finds the IV');
eq(r.def, [0, 0], 'default knobs answer both minis'); eq(r.defMap, 'MPK mini IV → petal true', 'the default map is the IV'); eq(r.map3, 'MPK mini 3 → petal true', 'a mini 3 gets its own map');
eq(r.win, ['midi', 'daw', 'plugin', null], 'Windows port names');
eq(r.downs, 1, 'a pad fires once'); eq(r.held, [4], 'pad note 40 held'); eq(r.freed, 0, 'and released'); eq(r.plugNote, false, 'plugin port plays nothing');
eq(r.touch, 100, 'first touch does not jump'); eq(r.nudge >= 100 && r.nudge <= 101, true, 'a nudge is small'); eq(r.top, 127, 'reaches the top');
eq(r.down1 >= 59 && r.down1 <= 60, true, 'turning down is small'); eq(r.bottom, 0, 'reaches the bottom'); eq(r.mode === 'relative', false, 'stays absolute');
eq(r.steps > 2, true, 'stepped slots move');
eq([r.d0, r.d1, r.d2, r.d3], [false, true, false, true], 'play and encoder press toggle the drums');
eq(r.dubEmpty, 'empty', 'overdub never starts a first take'); eq(r.rec, 'rec', 'record'); eq(r.play, 'play', 'record closes the loop'); eq(r.stop, 'stopped', 'loop stops'); eq(r.dub, 'dub', 'overdub from stopped');
eq([r.layers, r.undone], [2, 1], 'undo drops the overdub'); eq(r.beat, [true, true], '+ and − step the beat');
eq([r.sndWait, r.snd, r.sndBack], [3, 6, 5], 'encoder steps the sound once it settles');
eq(r.stickY, 0, 'mod wheel never arps'); eq(r.stickX > .9, true, 'pitch wheel arps'); eq(r.learn, [24, false], 'learn skips the joystick'); eq([r.k3, r.learn3], [33, true], 'mini 3 unchanged');
console.log('errors', JSON.stringify(errors));
await b.close();
