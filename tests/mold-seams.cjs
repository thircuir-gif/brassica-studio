// Run with node tests/mold-seams.cjs [path/to/Atelier/index.html]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = process.argv[2] || require('node:path').join(__dirname, '..', 'index.html');
const core = [...fs.readFileSync(html,'utf8').matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
  .map(m => m[1]).find(s => s.trim());
const {FC, VAR} = new Function(core + '\nreturn {FC, VAR}')();
for (const name of ['savoy','brussels']) {
  const p = {...FC.DEFAULTS,...VAR.params(name), cabSeed:3405, stemH:0, calyx:0, stemSep:false,
    tubeMode:'off', shrink:18, noUndercut:true, seamMode:'curved'};
  const f = FC.buildForm(p, ...FC.fineRes(p,1000)), a = FC.analyze(f), N = a.seams.N;
  const A = Math.ceil(f.NC / N) + 4;
  for (const step of [1,3]) {
    const pieces = FC.moldPieces(f, a, A, step);
    assert.equal(pieces.length, N+2);
    for (const up of [true,false]) {
      const z = Math.fround(f.z[up ? a.caps.jTop - 1 : a.caps.jBot + 1]);
      const cap = pieces[N + (up ? 0 : 1)].positions, capCols = 2 * (A*N+1);
      const row = up ? 0 : cap.length / 3 - capCols;
      for (let n = 0; n < N; n++) {
        const side = pieces[n].positions, cols = 2 * (A+1);
        const first = up ? side.length / 3 - cols : 0;
        for (let j = 0; j < cols; j++) {
          const index = (first+j)*3;
          assert.equal(side[index+2], z, name+' flange leaves the parting plane');
          const c = j <= A ? n*A+j : capCols-1-(n*A+cols-1-j);
          for (const axis of [0,1,2]) assert.ok(Math.abs(side[index+axis] - cap[3*(row+c)+axis]) < .0001,
            name+' cap and side must meet on the same contour');
        }
      }
    }
  }
}
console.log('Savoy and sprout cap contours match the sides at full and reduced resolution');
