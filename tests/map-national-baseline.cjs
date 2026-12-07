'use strict';
// Baseline for existing national point data. No network calls.
// Usage: node tests/map-national-baseline.cjs stations.json localgovjp.json
function runBaseline(api, seedData, sources) {
  function check(ok, message) { if (!ok) throw new Error(message); }
  const report = {};
  for (const k of ['stations', 'cities']) {
    const src = sources[k], full = src.rows;
    const spec = api.specs[k];
    check(src.sha === spec.sha, k + ': source blob hash mismatch');
    check(Array.isArray(full) && full.length === spec.count, k + ': source count mismatch');
    const seed = api.seedRows(seedData, k);
    check(seed.length === (k === 'stations' ? 174 : 47), k + ': baseline seed count changed');
    const key = r => JSON.stringify(k === 'stations'
      ? [r.name, +r.lng, +r.lat, r.operator, r.line]
      : [r.city, +r.lng, +r.lat, r.pref, r.citykana]);
    const sourceKeys = new Set(full.map(key));
    const missing = seed.filter(r => !sourceKeys.has(key(r)));
    check(missing.length === 0, k + ': bundled rows differ from source');
    const points = api.pointRows(k, full);
    check(points.length === full.length, k + ': point count changed');
    const index = api.indexRows(points);
    let maxErrorDeg = 0, indexMisses = 0;
    for (let i = 0; i < points.length; i++) {
      const p = points[i], row = full[i];
      check(p.p[0] === +row.lng && p.p[1] === +row.lat, k + ': original coordinate changed');
      check(p.name && p.source && p.sourceDate, k + ': metadata missing');
      const back = api.inv(p.xy);
      maxErrorDeg = Math.max(maxErrorDeg, Math.abs(back[0]-p.p[0]), Math.abs(back[1]-p.p[1]));
      if (!api.visible(index, p.xy, p.xy).includes(p)) indexMisses++;
    }
    check(maxErrorDeg < 1e-10, k + ': projection error');
    check(indexMisses === 0, k + ': spatial index misses');
    // Verify wider viewports against brute force, including nationwide fallback.
    const views = [
      [[122,20],[154,46]], [[139.5,35.5],[140,36]],
      [[140,42],[146,46]], [[122,23],[131,31]],
      [[134,33],[136,36]], [[139.75,35.65],[139.77,35.70]]
    ];
    for (const [a,b] of views) {
      const lo=api.merc(a), hi=api.merc(b);
      const expected=points.filter(p=>p.xy[0]>=lo[0]&&p.xy[0]<=hi[0]&&p.xy[1]>=lo[1]&&p.xy[1]<=hi[1]);
      const actual=api.visible(index,lo,hi), found=new Set(actual);
      check(actual.length===expected.length && expected.every(p=>found.has(p)), k+': viewport mismatch');
    }
    report[k] = { bundled: seed.length, source: full.length, missing: missing.length,
      indexMisses, maxErrorDeg, viewports: views.length };
  }
  api.setup({schedule(){}});
  check(api.points().length === 221, 'offline clean boot count mismatch');
  report.cleanBootPoints = api.points().length;
  return report;
}
module.exports = {runBaseline};
if (require.main === module) {
  const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
  const {createHash} = require('node:crypto');
  if (process.argv.length !== 4) {
    console.error('Usage: node tests/map-national-baseline.cjs stations.json localgovjp.json');
    process.exit(2);
  }
  const root = path.resolve(__dirname, '..');
  const ctx = vm.createContext({window:{},module:{exports:{}},document:{getElementById:()=>null},
    fetch(){throw new Error('Network forbidden during baseline');}});
  for (const f of ['map-seed396.js','map-national396.js']) {
    vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
  }
  const sources = {};
  for (const [i,k] of ['stations','cities'].entries()) {
    const raw = fs.readFileSync(process.argv[i+2]);
    const sha = createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex');
    sources[k] = {sha,rows:JSON.parse(raw.toString('utf8'))};
  }
  console.log(JSON.stringify(runBaseline(ctx.module.exports,ctx.window.OFFLINE_SEED396,sources),null,2));
}
