// Korg (TRITON) taktile profile: knobs, sliders → mix, F1–F8 → drum sections, touchpad, ch10 pads, the DAW port's transport, learn steps: node tests/taktile.mjs
import { chromium } from 'playwright';
import { U } from './lib.mjs';
const b = await chromium.launch({channel:'chrome', args:['--autoplay-policy=no-user-gesture-required', '--mute-audio']});
const p = await b.newPage({viewport:{width:1512, height:855}}); const errors = []; p.on('pageerror', x => errors.push(x.message));
await p.goto(U); await p.evaluate(() => { localStorage.clear(); sessionStorage['petal.smpnag'] = 'x'; }); await p.reload(); await p.waitForTimeout(900);
const r = await p.evaluate(async () => {
  const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
  ensureStart(); await w(300);
  autoController(["TRITON taktile-49 KEYBOARD", "TRITON taktile-49 CTRL"]); out.profile = MAP.profile; out.t = taktile();
  onMidi({data:[0xB0, 16, 0]}); out.knob1 = KNOBS[0].v;                                     // knob 1 → sound
  onMidi({data:[0xB0, 13, 127]}); out.space = KNOBS[KI("space")].v;                         // touchpad Y → space
  onMidi({data:[0xB0, 24, 20]}); out.clvl = +$("clvl").value; out.clvlMin = +$("clvl").min; // slider 1 → chords level
  onMidi({data:[0x99, 40, 100]}); out.dimHeld = [...S.pads].map(i => PADS[i].id); onMidi({data:[0x89, 40, 0]});   // pad E2 → dim
  out.drumsBefore = D.on; onMidi({data:[0xB0, 32, 127]}); onMidi({data:[0xB0, 32, 0]}); await w(400); out.drumsAfterF1 = D.on;
  const daw = {name:"TRITON taktile-49 CTRL"}; DAWIN.add(daw);
  onMidi({data:[0x90, 0x5D, 127], currentTarget:daw}); await w(200); out.drumsAfterStop = D.on;      // STOP on the Mackie port
  onMidi({data:[0x90, 60, 127], currentTarget:daw}); out.dawNoteActive = !!S.active;                 // a Mackie note never plays a chord
  onMidi({data:[0xE0, 0, 0], currentTarget:daw}); out.bend = bendCents;
  const s0 = currentSound(); onMidi({data:[0x90, 0x2F, 127], currentTarget:daw}); out.soundStep = s0 !== currentSound();
  learnTargets = LEARN_TAKTILE(49); out.learnSteps = learnTargets.length;
  learn = {step:-1}; learnNext(); onMidi({data:[0x90, 70, 90]}); out.learnedPad = MAP.pads["0:n70"]; learnEnd("x");
  setController("TRITON taktile-25 / taktile 25"); onMidi({data:[0xB0, 24, 0]}); out.k25 = KNOBS[0].v; out.sliders25 = !!MAP.sliders;
  return out;
});
console.log(JSON.stringify(r));
const fail = (c, m) => { if (!c) console.log('FAIL', m); };
fail(r.profile === 'TRITON taktile-49 / taktile 49' && r.t === 49, 'auto-picks the 49');
fail(r.knob1 === 0, 'knob 1 (CC16) turns sound'); fail(r.space === 127, 'touchpad Y (CC13) turns space');
fail(Math.abs(r.clvl - r.clvlMin) > 0, 'slider 1 (CC24) sets chords level');
fail(r.dimHeld.includes('dim'), 'pad ch10 note 40 = dim');
fail(!r.drumsBefore && r.drumsAfterF1, 'F1 starts the drums'); fail(!r.drumsAfterStop, 'STOP (DAW port) stops them');
fail(!r.dawNoteActive && r.bend === 0, 'DAW port notes and bend are ignored'); fail(r.soundStep, 'TRACK ▶ steps the sound');
fail(r.learnSteps === 42 && r.learnedPad === 0, 'taktile learn: 42 steps, first is pad → 6');
fail(r.k25 === 0 && !r.sliders25, 'taktile-25: sliders are the knobs');
console.log('errors', JSON.stringify(errors));
await b.close();
