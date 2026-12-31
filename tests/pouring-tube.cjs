// Run with node tests/pouring-tube.cjs [path/to/Atelier/index.html] [--all]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const file = process.argv.slice(2).find(s => s !== '--all') || require('node:path').join(__dirname, '..', 'index.html');
const code = [...fs.readFileSync(file,'utf8').matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(x => x[1]).filter(Boolean);
new Function(code.join('\n')); // parse both the UI and engine
const all = process.argv.includes('--all');
let meshes = 0;
function closed(name, m) {
  const p = m.positions, t = m.indices, vertices = new Map(), ids = [];
  assert.ok(p.length && t.length && p.every(Number.isFinite), name);
  for (let i=0; i<p.length; i+=3) {
    const key = p[i]+','+p[i+1]+','+p[i+2];
    if (!vertices.has(key)) vertices.set(key, vertices.size);
    ids.push(vertices.get(key));
  }
  const edges = new Map(), n = ids.length;
  for (let i=0; i<t.length; i+=3) {
    const a=t[i]*3, b=t[i+1]*3, c=t[i+2]*3;
    const x=p[b]-p[a], y=p[b+1]-p[a+1], z=p[b+2]-p[a+2];
    const X=p[c]-p[a], Y=p[c+1]-p[a+1], Z=p[c+2]-p[a+2];
    assert.ok(Math.hypot(y*Z-z*Y,z*X-x*Z,x*Y-y*X)>1e-11, name+' collapsed triangle '+i/3);
    for (let j=0; j<3; j++) {
      const u = ids[t[i+j]], v = ids[t[i+(j+1)%3]];
      const key = Math.min(u,v)*n + Math.max(u,v);
      const previous = edges.get(key)||0, direction = u<v ? 1 : 3;
      assert.ok(!previous || previous+direction===4, name+' inconsistent edge');
      edges.set(key, previous+direction);
    }
  }
  for (const value of edges.values()) assert.equal(value,4,name+' edge must have two opposite uses');
  meshes++;
}
const {FC,VAR} = new Function(code[0]+'\nreturn {FC,VAR}')();
let examples = 0;
for (const k of all ? Object.keys(VAR.V) : ['brussels','savoy']) {
  const sample = {...FC.DEFAULTS,...VAR.params(k),stemH:0,calyx:0,stemSep:false,cabSeed:25,noUndercut:true};
  for(const tubeMode of ['off','auto','custom']) {
    const p = {...sample,tubeMode,opening:3,spareHeight:4};
    const f=FC.buildForm(p,120,126), a=FC.analyze(f), m=FC.formMesh(f);
    const name=k+' '+tubeMode, off=tubeMode==='off';
    closed(name,m);
    assert.equal(f.spareR===0,off);
    assert.equal(f.spareH===0,off);
    if (off) {assert.equal(m.vStart,1);assert.ok(!f.marks);}
    if (tubeMode==='auto' && k==='brussels') assert.ok(f.spareH<=10 && f.spareR<f.baseMinR*.75);
    if (tubeMode==='custom') { assert.equal(f.spareH,4);assert.ok(f.spareR<=1.5*f.k); }
    for(const line of FC.seamLines(f,a))assert.ok(line.flat().every(Number.isFinite));
    FC.moldPieces(f,a,48).forEach((piece,i)=>closed(name+' mold '+i,piece));
    examples++;
  }
}
console.log('Brassica',examples,'designs,',meshes,'closed meshes');

