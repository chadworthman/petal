// petal test runner, zero dependencies.
//   node run.mjs smoke            the quick check
//   node run.mjs full             the full regression set
//   node run.mjs smoke full       both
//   node run.mjs t5 keys          named scripts
// Base URL comes from PETAL_URL (default http://127.0.0.1:8791/). Screenshots land in tests/out/.
// A script fails on: a non-zero exit, a timeout, any output line containing "FAIL",
// a non-empty `errors [...]` line, or no `errors` line at all.
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const DIR = fileURLToPath(new URL('.', import.meta.url));
const GROUPS = {
  smoke: ['smoke'],
  full: ['t5', 't6', 't8', 't10', 't11', 't12', 't14', 't20', 't21', 't23', 't25', 'off', 'lite', 'docchk', 'keys', 'landing', 'theory', 'arpalign', 'stems', 'pages', 'rails', 'mini4'],
};
const TIMEOUT = +(process.env.PETAL_TEST_TIMEOUT || 300) * 1000;
const JOBS = Math.max(1, +(process.env.PETAL_TEST_JOBS || 3));

const args = process.argv.slice(2);
const list = [...new Set((args.length ? args : ['smoke']).flatMap(a => GROUPS[a] || [a.replace(/\.mjs$/, '')]))];
const verbose = !!process.env.PETAL_TEST_VERBOSE;

function run(name) {
  return new Promise(resolve => {
    const t0 = Date.now(), out = [];
    const ch = spawn(process.execPath, [name + '.mjs'], { cwd: DIR, env: process.env });
    const timer = setTimeout(() => { out.push('FAIL: timed out after ' + TIMEOUT / 1000 + 's'); ch.kill('SIGKILL'); }, TIMEOUT);
    ch.stdout.on('data', d => out.push(d.toString()));
    ch.stderr.on('data', d => out.push(d.toString()));
    ch.on('close', code => {
      clearTimeout(timer);
      const text = out.join(''), lines = text.split('\n'), why = [];
      if (code) why.push('exit ' + code);
      const fails = lines.filter(l => l.includes('FAIL'));
      if (fails.length) why.push(...fails.map(l => l.trim().slice(0, 300)));
      const errLines = lines.filter(l => /^errors\b/.test(l));
      if (!errLines.length) why.push('no "errors" line printed');
      for (const l of errLines) if (!/^errors\s*\[\s*\]\s*$/.test(l)) why.push(l.slice(0, 300));
      resolve({ name, ok: !why.length, why, text, secs: ((Date.now() - t0) / 1000).toFixed(1) });
    });
  });
}

const t0 = Date.now(), results = [], queue = [...list];
console.log(`petal tests · ${list.length} script(s) · ${process.env.PETAL_URL || 'http://127.0.0.1:8791/'} · ${JOBS} at a time`);
await Promise.all(Array.from({ length: Math.min(JOBS, list.length) }, async () => {
  while (queue.length) {
    const r = await run(queue.shift()); results.push(r);
    console.log(`${r.ok ? 'pass' : 'FAIL'}  ${r.name.padEnd(8)} ${r.secs}s`);
    if (!r.ok || verbose) {
      for (const w of r.why) console.log('      ' + w);
      if (!r.ok || verbose) console.log(r.text.split('\n').map(l => '      | ' + l.slice(0, 400)).join('\n'));
    }
  }
}));
const bad = results.filter(r => !r.ok);
console.log(`\n${bad.length ? 'FAILED' : 'PASSED'}: ${results.length - bad.length}/${results.length} passed in ${((Date.now() - t0) / 1000).toFixed(0)}s` + (bad.length ? ' · failed: ' + bad.map(r => r.name).join(', ') : ''));
process.exit(bad.length ? 1 : 0);
