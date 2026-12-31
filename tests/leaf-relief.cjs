// Run with node tests/leaf-relief.cjs [path/to/Atelier/index.html]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const file = process.argv[2] || require('node:path').join(__dirname, '..', 'index.html');
const core = [...fs.readFileSync(file, 'utf8').matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
  .map(m => m[1]).find(s => s.trim());
const { FC, VAR } = new Function(core + '\nreturn { FC, VAR }')();
// A fourth difference divided by 16 gives the amplitude of alternating
// samples and ignores cubic or gentler changes. Evaluate the middle band
// of the head in fired mm. These are regression limits on two fixed recipes.
function ripple(f) {
  const { NC, NR, rho, k } = f;
  let sum = 0, n = 0;
  for (let j = Math.floor(.21 * NR); j < .80 * NR; j++) {
    for (let i = 2; i < NC - 2; i++) {
      const q = j * NC + i;
      const d = (rho[q-2] - 4*rho[q-1] + 6*rho[q] - 4*rho[q+1] + rho[q+2]) / (16 * k);
      sum += d * d;
      n++;
    }
  }
  return Math.sqrt(sum / n);
}
for (const [name, captureLimit, printLimit] of [['savoy', .03, .032], ['brussels', .005, .006]]) {
  const p = { ...FC.DEFAULTS, ...VAR.params(name), cabSeed: 7, stemH: 0, calyx: 0,
    stemSep: false, noUndercut: true, tubeMode: 'off', shrink: 18 };
  const original = JSON.stringify(p);
  if (name === 'brussels') assert.deepEqual([p.width, p.height, p.veinW, p.veinMm], [42, 45, 1, .42]);
  const saved = FC.buildForm(p, ...FC.captureRes(p));
  const master = FC.buildForm(p, ...FC.fineRes(p, 1000)), a = FC.analyze(master);
  const c = ripple(saved), m = ripple(master);
  assert.ok(c > 0 && m > 0 && c < captureLimit && m < printLimit, name + ' high-frequency variation ' + [c, m]);
  assert.equal(master.spareR, 0);
  assert.equal(master.spareH, 0);
  assert.equal(a.lockPct, 0);
  assert.equal(JSON.stringify(p), original, 'preserve the recipe');
  console.log(name, 'capture and master ripple in fired mm', c.toFixed(4), m.toFixed(4));
}
