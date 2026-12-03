// music theory (~3 s): every demo chord token parses to the right notes, sections fill whole bars, voicings stay out of
// low-register mud, auto bass lines don't sit a minor 9th under the chord, diatonic chords follow the scale's own thirds,
// and names are spelled for their key and chord (C♯m = C♯ E G♯, B♭ in F major, D♭ major not C♯ major).
import { chromium } from 'playwright';
import { U } from './lib.mjs';

const b = await chromium.launch({ channel: 'chrome' });
const errors = [];
let fails = 0;
const check = (ok, what, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ' · ' + detail : ''}`); };
const c = await b.newContext(); await c.addInitScript(() => { localStorage.clear(); sessionStorage.setItem('petal.smpnag', 'x'); });
const p = await c.newPage(); p.on('pageerror', e => errors.push(e.message));
await p.goto(U); await p.waitForFunction(() => typeof SONGS !== 'undefined', null, { timeout: 15000 });

const r = await p.evaluate(() => {
  // what each demo suffix should be, written out independently of CQ
  const EXP = { 5: [0, 7], aug: [0, 4, 8], madd4: [0, 3, 5, 7], '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14], M9: [0, 4, 7, 11, 14], 9: [0, 4, 7, 10, 14],
    sus: [0, 5, 7], '7sus': [0, 5, 7, 10], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], dim: [0, 3, 6], m7b5: [0, 3, 6, 10], 69: [0, 4, 7, 9, 14], add9: [0, 4, 7, 14] };
  const LIM = { 1: 52, 2: 51, 3: 48, 4: 46 };   // lowest note a 2nd / 3rd may start on: m2 E3, M2 E♭3, m3 C3, M3 B♭2
  const secs = [], out = { tokens: 0, bad: [], bars: [], mud: [], clash: [] };
  for (const s of SONGS) {
    if (s.segs) s.segs.forEach((g, i) => secs.push({ w: `${s.name} · ${g.cap || 'seg ' + i}`, chords: g.chords, k: g.knobs, spread: s.spread }));
    else if (s.medley) s.medley.forEach((g, i) => secs.push({ w: `${s.name} · ${g.cap}`, chords: g.chords, medley: true }));
    else { secs.push({ w: s.name + ' · verse', chords: s.v, k: s.knobs, spread: s.spread }); secs.push({ w: s.name + ' · chorus', chords: s.c, k: { ...s.knobs, ...(s.ck || {}) }, spread: s.spread });
      (s.extra || []).forEach(e => secs.push({ w: `${s.name} · ${e.cap}`, chords: e.chords, k: { ...s.knobs, ...e.k }, spread: s.spread })); }
  }
  for (const sec of secs) {
    let bars = 0, prev = null;
    for (const tok of sec.chords.trim().split(/\s+/)) {
      if (sec.medley) { if (!/^[A-G][#b]?(:[\d.]+)?$/.test(tok)) out.bad.push(`${sec.w}: ${tok}`); bars += +(tok.split(':')[1] || 1); continue; }
      out.tokens++;
      const m = tok.match(/^([A-G][#b]?)([^:]*)(?::([\d.]+))?$/); if (!m) { out.bad.push(`${sec.w}: ${tok} unparsable`); continue; }
      bars += +(m[3] || 1);
      if (!(m[2] in CQ) || !EXP[m[2]]) { out.bad.push(`${sec.w}: ${tok} → no such quality`); continue; }
      const [r, ...ids] = chordSpec(tok)[0].split(' '), root = PCN[r], sq = Object.keys(SECRET).find(k => SECRET[k].pads.join() === ids.join()), q = sq || ids[0], ext = new Set(sq ? [] : ids.slice(1));   // a pad combo is a secret chord
      const got = [...new Set(chordIntervals(q, ext).map(x => x % 12))].sort((a, b) => a - b), want = [...new Set(EXP[m[2]].map(x => x % 12))].sort((a, b) => a - b);
      if (got.join() !== want.join()) out.bad.push(`${sec.w}: ${tok} = [${got}] want [${want}]`);
      const v0 = voice(root, chordIntervals(q, ext), prev, sec.spread), v = shiftVoicing(v0, vSteps(sec.k.voicing ?? 64)); prev = v0;
      for (let i = 0; i + 1 < v.length; i++) { const l = LIM[v[i + 1] - v[i]]; if (l && v[i] < l) out.mud.push(`${sec.w}: ${tok} ${noteName(v[i])}–${noteName(v[i + 1])}`); }
      const bm = sec.k.bm, toks = BASS_MOVES[bm] ? [...new Set(BASS_MOVES[bm].split(' '))].filter(t => /^[R3567O]$/.test(t)) : ['R'];
      const sv = [S.voicing, S.root]; S.voicing = v; S.root = root;
      for (const t of toks) { const bn = bassTone(t, bassNote(root)), hit = v.filter(n => n > bn && (n - bn) % 12 === 1); if (hit.length) out.clash.push(`${sec.w}: ${tok} ${bm} "${t}" bass ${noteName(bn)} under ${hit.map(noteName)}`); }
      [S.voicing, S.root] = sv;
    }
    if (Math.abs(bars - Math.round(bars)) > 1e-6) out.bars.push(`${sec.w}: ${bars} bars`);
  }
  // diatonic triads: the scale's stacked thirds wherever they make a maj / min / dim triad
  out.dia = [];
  for (const m of MODE_IDS) SCALES[m].forEach((r, d, sc) => { const t = (sc[(d + 2) % 7] - r + 12) % 12, f = (sc[(d + 4) % 7] - r + 12) % 12;
    const q = f === 7 && t === 4 ? 'maj' : f === 7 && t === 3 ? 'min' : f === 6 && t === 3 ? 'dim' : null; if (q && DIATONIC[m][d] !== q) out.dia.push(`${m} ${d + 1}: ${DIATONIC[m][d]} want ${q}`); });
  // spelling
  const sp = [], name = (lock, tonic, mode, root, q, ext, spell) => { Object.assign(S, { lock, tonic, mode }); SPELL = spell; S.root = root; S.q = q; S.ext = new Set(ext);
    const v = voice(root, chordIntervals(q, S.ext), null, 0); return chordName(root, q, S.ext) + ' ' + v.map(n => chordNote(n)).sort().join(' ').replace(/\d/g, ''); };
  const want = [[[false, 0, 'maj', 1, 'min', [], { pc: 1, name: 'C♯' }], 'C♯m C♯ E G♯'],          // a demo's C#m (mirrorball): G♯, not A♭
    [[true, 4, 'maj', 8, 'min', ['m7']], 'G♯m7 B D♯ F♯ G♯'], [[true, 5, 'maj', 10, 'maj', ['M7']], 'B♭maj7 A B♭ D F'],
    [[true, 1, 'maj', 1, 'maj', []], 'D♭ A♭ D♭ F'], [[true, 6, 'maj', 11, 'maj', []], 'B B D♯ F♯'], [[true, 3, 'min', 3, 'min', ['m7']], 'E♭m7 B♭ D♭ E♭ G♭'],
    [[false, 0, 'maj', 8, 'maj', ['m7', '9']], 'A♭9 A♭ B♭ C E♭ G♭'], [[false, 0, 'maj', 6, 'min', []], 'F♯m A C♯ F♯']];
  for (const [a, w] of want) { const g = name(...a); if (g !== w) sp.push(`${g} want ${w}`); }
  Object.assign(S, { lock: true, tonic: 1, mode: 'maj' }); const kl = keyLabel(); if (kl !== 'D♭ major') sp.push(`key ${kl} want D♭ major`);
  Object.assign(S, { tonic: 8, mode: 'min' }); const k2 = keyLabel(); if (k2 !== 'G♯ minor') sp.push(`key ${k2} want G♯ minor`);
  SPELL = null; S.lock = false;
  out.sp = sp; out.secs = secs.length; return out;
});
check(r.tokens > 120 && !r.bad.length, 'every demo chord token is the chord it names', r.bad.length ? r.bad.slice(0, 6).join(' | ') : `${r.tokens} tokens in ${r.secs} sections`);
check(!r.bars.length, 'every section fills whole bars', r.bars.join(' | '));
check(!r.mud.length, 'no 2nds or 3rds below the low interval limits', r.mud.slice(0, 6).join(' | '));
check(!r.clash.length, 'auto bass never a minor 9th under a chord tone', r.clash.slice(0, 6).join(' | '));
check(!r.dia.length, 'diatonic chords follow the scale', r.dia.join(' | '));
check(!r.sp.length, 'names spelled for the key and the chord', r.sp.join(' | '));
console.log('errors', JSON.stringify(errors));
await b.close();
process.exit(fails || errors.length ? 1 : 0);
