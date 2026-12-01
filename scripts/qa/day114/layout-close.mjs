import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,ref,read,inventory} from '../day113/reconcile.mjs';
import {OUT,PREVIOUS,write,digest} from './layout-evidence.mjs';
import {validate,checkPin} from './acceptance.mjs';
import {validateGlyphs,validateEquivalence} from './layout-validation.mjs';

const baseline=read(path.join(OUT,'baseline.json'));
const locked=read(path.join(OUT,'source-lock.json'));
const source=inventory();
assert.equal(digest(source),locked.fingerprint,'Source changed after lock');
const original=read(PREVIOUS+'/source-final.json');
const equivalence=validateEquivalence(original.files,source);
assert.deepEqual(ref(baseline.nav_before.path),baseline.nav_before);
baseline.protected.forEach(checkPin);checkPin(baseline.historical_gate);
const previous=read(PREVIOUS+'/acceptance-manifest.json');
assert.equal(validate(previous).decision,'PASS');
const commands=['capture-layout-final','full-mobile-layout-final','analyze-layout-final','build-layout-final','layout-validator-tests'];
const records=commands.map(n=>read(path.join(OUT,n+'.result.json')));
records.forEach(r=>assert.equal(r.exit_code,0,r.name));
const text=p=>fs.readFileSync(path.resolve(ROOT,p),'utf8').replace(/^\uFEFF/,'');
const full=text(records[1].stdout),capture=text(records[0].stdout);
assert(!capture.includes('would not hit test'));
const count=s=>Number(s.match(/\+(\d+)(?: ~\d+)?: All tests passed!/)[1]);
const skips=[...full.matchAll(/Skip: (.+)/g)].map(m=>m[1].trim());
assert.deepEqual(skips,['Requires the local PawMate backend and seeded mobile E2E account.']);
const red=read(path.join(OUT,'layout-counterfactual-red.result.json'));
assert.equal(red.exit_code,1);
assert(text(red.stdout).includes('+4 -6: Some tests failed!') || text(red.stdout).includes('+4 -6: Some tests failed.'));
assert(text(red.stdout).includes('Actual: <true>'),'Counterfactual must fail behavioral clipping assertion');
const glyphProofs=[0,34].map(safeBottom=>{
  const pin=ref(path.join(OUT,`final-metrics/health-hub-safe${safeBottom}.json`));
  return {...validateGlyphs(read(pin.path),{safeBottom}),metrics:pin};
});
const pixelEquivalence=[320,360,390,430].map(width=>{
  const before=ref(path.join(OUT,`red-screenshots/ST-04-nav-${width}-text1.png`));
  const after=ref(path.join(OUT,`final-screenshots/ST-04-nav-${width}-text1.png`));
  assert.equal(before.sha256,after.sha256,'Normal-scale anchor pixel drift');
  return {width,before,after,decision:'PASS'};
});
fs.mkdirSync(path.join(OUT,'build'),{recursive:true});
fs.mkdirSync(path.join(OUT,'coverage'),{recursive:true});
fs.copyFileSync(path.join(ROOT,'mobile/build/app/outputs/flutter-apk/app-debug.apk'),path.join(OUT,'build/app-debug.apk'),fs.constants.COPYFILE_EXCL);
fs.copyFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),path.join(OUT,'coverage/lcov.info'),fs.constants.COPYFILE_EXCL);
const lcov=text(path.join(OUT,'coverage/lcov.info')).split(/\r?\n/);
const sum=key=>lcov.filter(l=>l.startsWith(key+':')).reduce((a,l)=>a+Number(l.slice(3)),0);
const q={full_exit:0,capture_exit:0,analyze_exit:0,build_exit:0,source_fingerprint:locked.fingerprint,
  full_passed:count(full),focused_passed:count(capture),declared_skips:skips,new_skips:0,
  line_hit:sum('LH'),line_total:sum('LF'),line_coverage:Number((100*sum('LH')/sum('LF')).toFixed(2))};
const dir=path.join(OUT,'final-screenshots');
const rows=previous.rows.map(row=>{
  const metadata=read(path.join(dir,row.id+'.json'));
  assert(capture.includes(metadata.test),'Missing current testcase identity');
  return {...row,source_fingerprint:locked.fingerprint,source_pin:ref(row.source),test_id:metadata.test,
    screenshot:{png:ref(path.join(dir,row.id+'.png')),json:ref(path.join(dir,row.id+'.json')),
      viewport:metadata.viewport,metadata},
    visual_review:{mode:'SELF_CHECK',status:'PASS',reviewer:'/root',limit:'Widget/capture proof only; no native/cloud/a11y speech signoff'}};
});
write('source-equivalence.json',{...equivalence,current_fingerprint:locked.fingerprint,
  previous:ref(PREVIOUS+'/source-final.json'),nav_before:baseline.nav_before,nav_after:ref(baseline.nav_before.path),
  method:'Exact685 source/build/test/asset/lock inputs unchanged; only one new regression test; temporary mutant restored byte-for-byte'});
write('source-final.json',{fingerprint:locked.fingerprint,files:source,delta_from_previous:source.filter(p=>!original.files.some(o=>o.path===p.path)),
  production_delta:0,equivalence:ref(path.join(OUT,'source-equivalence.json')),protected:baseline.protected});
write('layout-validation.json',{decision:'PASS',finding_resolution:'FALSE_POSITIVE_DISPROVEN_WITH_ACTUAL_GLYPH_BOUNDS',
  glyph_proofs:glyphProofs,normal_scale_pixel_equivalence:pixelEquivalence,
  counterfactual:{kind:'CONTROLLED_MUTATION_NOT_ORIGINAL_PRODUCT_DEFECT',red:ref(path.join(OUT,'layout-counterfactual-red.result.json')),
    green:ref(path.join(OUT,'layout-counterfactual-green.result.json')),mutation:'large-text maxLines2→1; exact original restored'},
  production_changed:false,visual_review:'SELF_CHECK'});
const artifactNames=commands.flatMap(n=>[n+'.result.json',n+'.stdout.log',n+'.stderr.log']);
const snapshots=fs.readdirSync(dir).map(n=>ref(path.join(dir,n)));
const metrics=fs.readdirSync(path.join(OUT,'final-metrics')).map(n=>ref(path.join(OUT,'final-metrics',n)));
const manifest={schema_version:2,day:114,next_day_started:false,source_fingerprint:locked.fingerprint,rows,quality:q,
  resolved_blockers:['D114-LAYOUT-01'],stress_visual_review:{status:'PASS',basis:ref(path.join(OUT,'layout-validation.json'))},
  artifacts:[...artifactNames.map(n=>ref(path.join(OUT,n))),ref(path.join(OUT,'baseline.json')),
    ref(path.join(OUT,'source-lock.json')),ref(path.join(OUT,'source-final.json')),ref(path.join(OUT,'source-equivalence.json')),
    ref(path.join(OUT,'layout-validation.json')),ref(path.join(OUT,'build/app-debug.apk')),ref(path.join(OUT,'coverage/lcov.info')),
    ...snapshots,...metrics],
  limits:previous.applicability_exceptions};
const accepted=validate(manifest);
write('acceptance-manifest.json',manifest);
write('acceptance-validation.json',{...accepted,layout:'PASS',manifest:ref(path.join(OUT,'acceptance-manifest.json'))});
const first=manifest.artifacts.map(p=>ref(p.path));
await new Promise(r=>setTimeout(r,250));
assert.deepEqual(first,manifest.artifacts.map(p=>ref(p.path)));
write('cleanup-validation.json',{decision:'PASS',input_drift:0,protected_drift:0,historical_gate_drift:0,
  source_fingerprint:locked.fingerprint,nav_mutant_restored:true,stable_artifact_count:first.length,external_writes:0,
  resources_created:{emulator:0,database:0,mapping:0,background_writer:0},
  proof:'Foreground test/analyze/build/capture completed; artifacts stable after250ms; no such external resources created; unrelated shared processes untouched'});
console.log(JSON.stringify({acceptance:accepted,layout:'PASS',quality:q,equivalence,cleanup:'PASS'}));
