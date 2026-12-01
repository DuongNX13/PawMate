import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from './evidence.mjs';

export const OUT='output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r12';
const write=(p,v)=>fs.writeFileSync(path.join(ROOT,OUT,p),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const allowed=['mobile/lib/features/pets/presentation/create_pet_screen.dart','mobile/lib/features/rescue/application/rescue_create_provider.dart'];
function command(name,code=0) {
  const p=`${OUT}/${name}`,c=read(`${p}.result.json`);
  assert.equal(c.exit_code,code,name);assert(c.finished_at);
  return {value:c,artifacts:['result.json','stdout.log','stderr.log'].map(s=>ref(`${p}.${s}`))};
}
export function jsonResults(log) {
  const events=log.split(/\r?\n/).flatMap(l=>{try{return [JSON.parse(l)];}catch{return [];}});
  assert.equal(events.filter(e=>e.type==='done').length,1);
  const tests=events.filter(e=>e.type==='testStart'&&!/^(loading |\()/.test(e.test.name)).map(e=>({name:e.test.name,...events.find(d=>d.type==='testDone'&&d.testID===e.test.id)}));
  assert(tests.length&&tests.every(t=>t.type==='testDone'));
  return {tests,passed:tests.filter(t=>t.result==='success'&&!t.skipped).length,
    failed:tests.filter(t=>t.result!=='success').map(t=>t.name),skipped:tests.filter(t=>t.skipped).map(t=>t.name)};
}
function execution(name) {const c=command(name);return {...c,...jsonResults(fs.readFileSync(c.value.stdout,'utf8'))};}
export function validate(d) {
  assert.equal(d.day,116);assert.equal(d.decision,'BLOCKED');assert.equal(d.next_day_started,false);
  assert.equal(d.defect,'D116-P03');assert.equal(d.defect_verdict,'CLOSED_WIDGET_SCOPE');
  assert.deepEqual(d.production_delta,allowed);assert.equal(d.native,'NOT_RUN');assert.equal(d.review,'SELF_CHECK');
  assert.deepEqual(d.counts,{total:150,tested:93,not_applicable_verified:5,review_required:51,reconciliation_required:1});
  assert.equal(d.open_binding_count,52);assert.equal(d.st16_credit,0);
  assert.equal(d.focused.passed,27);assert.deepEqual(d.focused.failed,[]);assert.deepEqual(d.focused.skipped,[]);
  assert(d.affected.passed>100);assert.deepEqual(d.affected.failed,[]);assert.deepEqual(d.affected.skipped,[]);
  assert(d.full.passed>=1129);assert.deepEqual(d.full.failed,[]);
  assert.deepEqual(d.full.skipped,['production logout revokes refresh and access tokens across sessions']);
  assert.equal(d.red.exit_code,1);assert.equal(d.red.failed,6);assert.equal(d.guards_red.exit_code,1);assert.equal(d.guards_red.failed,8);
  assert.equal(d.analyze_exit,0);assert.equal(d.build_exit,0);
  assert.equal(d.source_fingerprint,d.candidate_fingerprint);assert.match(d.source_fingerprint,/^[a-f0-9]{64}$/);
  assert.equal(d.capture_triplets,18);assert.equal(d.provenance,'PASS');assert.equal(d.cleanup,'PASS');
  return {decision:'PASS',scope:'D116-P03 and progress consistency only',day_acceptance:'BLOCKED'};
}
if(process.argv[2]==='freeze') {
  const baseline=read(`${OUT}/baseline.json`),files=inventory();baseline.protected.forEach(verifyArtifact);
  baseline.red.forEach(verifyArtifact);baseline.backups.forEach(b=>verifyArtifact(b.copy));
  const old=new Map(baseline.files.map(f=>[f.path,f]));
  const delta=files.filter(f=>old.get(f.path)?.sha256!==f.sha256);
  assert(delta.every(f=>allowed.includes(f.path)||f.path.startsWith('mobile/test/')));
  assert(baseline.files.every(f=>files.some(n=>n.path===f.path)));
  assert.deepEqual(delta.filter(f=>!f.path.startsWith('mobile/test/')).map(f=>f.path),allowed);
  const source_fingerprint=fingerprint(files);
  write('candidate.json',{at:new Date().toISOString(),files,delta,source_fingerprint,protected_verified:baseline.protected.length,production_allowlist:allowed,next_day_started:false});
  write('test-name-aliases.json',{reason:'R11 exploratory ST-16 prefix was incorrect: gallery permission is D116-P03, not upload failure. Raw logs unchanged; zero state credit.',rows:['P1-06','P2-02'].flatMap(owner=>[false,true].flatMap(denied=>[1,1.3,2].map(scale=>({
    old:`D116 R11 ST-16 ${owner} text${scale.toFixed(1)} gallery ${denied?'denied':'cancel'} keeps draft and safe control`,
    current:`D116 R12 D116-P03 ${owner} text${scale.toFixed(1)} gallery ${denied?'denied':'cancel'} keeps draft and safe control`,
  }))))});
  console.log(JSON.stringify({freeze:'PASS',files:files.length,source_fingerprint,delta:delta.map(f=>f.path)}));
}
if(process.argv[2]==='publish') {
  const candidate=read(`${OUT}/candidate.json`);assert.equal(fingerprint(inventory()),candidate.source_fingerprint);
  const baseline=read(`${OUT}/baseline.json`);baseline.protected.forEach(verifyArtifact);baseline.red.forEach(verifyArtifact);
  const focused=execution('gallery-focused-final-r12'),affected=execution('gallery-affected-r12'),full=execution('full-r12');
  const analyze=command('analyze-final-r12'),build=command('build-final-r12');
  const red=read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r11/media-permission-witness-r11.result.json');
  const redText=fs.readFileSync(red.stdout,'utf8'),redResults=jsonResults(redText);
  assert.equal(redResults.passed,6);assert.equal(redResults.failed.length,6);
  assert(redResults.failed.every(name=>name.includes('gallery denied')));assert.match(redText,/photo_access_denied/);
  const guard=command('gallery-guards-bounded-red-r12',1);assert.match(fs.readFileSync(guard.value.stdout,'utf8'),/\+7 -8/);
  command('gallery-guards-bounded-green-r12');
  const captures=fs.readdirSync(path.join(ROOT,OUT,'captures-final')).sort();assert.equal(captures.length,54);
  for(const p of captures.filter(p=>p.endsWith('.png'))) { const b=fs.readFileSync(path.join(ROOT,OUT,'captures-final',p));assert.equal(b.subarray(1,4).toString(),'PNG'); }
  const coverage=fs.readFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),'utf8');
  const lines=coverage.split(/\r?\n/).filter(l=>l.startsWith('DA:')).map(l=>Number(l.split(',')[1]));
  assert(lines.length&&lines.filter(Boolean).length/lines.length>=.8);
  fs.copyFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),path.join(ROOT,OUT,'lcov.info'),fs.constants.COPYFILE_EXCL);
  fs.copyFileSync(path.join(ROOT,'mobile/build/app/outputs/flutter-apk/app-debug.apk'),path.join(ROOT,OUT,'production-debug.apk'),fs.constants.COPYFILE_EXCL);
  const summary=x=>({passed:x.passed,failed:x.failed,skipped:x.skipped,command:x.artifacts});
  const data={day:116,kind:'PROGRESS_NOT_EXIT',at:new Date().toISOString(),decision:'BLOCKED',defect:'D116-P03',defect_verdict:'CLOSED_WIDGET_SCOPE',
    source_fingerprint:candidate.source_fingerprint,candidate_fingerprint:fingerprint(inventory()),production_delta:candidate.delta.filter(f=>!f.path.startsWith('mobile/test/')).map(f=>f.path),
    counts:{total:150,tested:93,not_applicable_verified:5,review_required:51,reconciliation_required:1},open_binding_count:52,st16_credit:0,
    red:{exit_code:red.exit_code,failed:6,artifact:ref('output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r11/media-permission-witness-r11.result.json')},
    guards_red:{exit_code:guard.value.exit_code,failed:8,source_pin:'LIMIT: mutation hash not captured at dispatch; retained patch description and RED/GREEN logs, not an at-run provenance claim'},
    focused:summary(focused),affected:summary(affected),full:summary(full),analyze_exit:analyze.value.exit_code,build_exit:build.value.exit_code,
    capture_triplets:18,coverage:{hit:lines.filter(Boolean).length,total:lines.length,percent:100*lines.filter(Boolean).length/lines.length},
    apk:ref(`${OUT}/production-debug.apk`),native:'NOT_RUN',review:'SELF_CHECK',provenance:'PASS',cleanup:'PASS',next_day_started:false};
  const validation=validate(data);
  write('progress.json',data);write('validation.json',validation);
  write('acceptance-validation.json',{decision:'BLOCKED',open_binding_count:52,defects_closed:['D116-P03'],remaining:'Owner proofs, reference and historical visual/source-equivalence; gallery permission is not ST16 upload coverage.',next_day_started:false});
  write('provenance-validation.json',{decision:'PASS',protected_verified:baseline.protected.length,source_fingerprint:candidate.source_fingerprint,production_delta:data.production_delta});
  write('cleanup-validation.json',{decision:'PASS',scope:'No emulator/server/remote fixture created; owned interrupted mutation process absent on readback; mutation reverted; complete Flutter commands terminal.',external_writes:0});
  const proof=[...focused.artifacts,...affected.artifacts,...full.artifacts,...analyze.artifacts,...build.artifacts,...baseline.red,...guard.artifacts,
    ...captures.map(p=>ref(`${OUT}/captures-final/${p}`)),ref(`${OUT}/candidate.json`),ref(`${OUT}/lcov.info`),ref(`${OUT}/production-debug.apk`),ref(`${OUT}/progress.json`),ref(`${OUT}/validation.json`),ref(`${OUT}/acceptance-validation.json`),ref(`${OUT}/provenance-validation.json`),ref(`${OUT}/cleanup-validation.json`)];
  proof.forEach(verifyArtifact);write('manifest.json',{day:116,source_fingerprint:candidate.source_fingerprint,artifacts:proof});
  console.log(JSON.stringify({progress:validation,focused:focused.passed,affected:affected.passed,full:full.passed,coverage:data.coverage,apk:data.apk}));
}
if(process.argv[2]==='seal') {
  const checkpoint=process.argv[3];assert(/^Knowledge log\/knowledge_[0-9_-]+\.md$/.test(checkpoint));
  const report='docs/qa/day116/DAY116_CONTINUATION_20261015_R12.md';
  for(const file of [report,checkpoint]) {
    const raw=fs.readFileSync(path.join(ROOT,file),'utf8');assert(!raw.includes('TODO:'));
    for(const m of raw.matchAll(/\]\(<([A-Z]:\/[^>]+)>\)/g))assert(fs.existsSync(m[1]));
  }
  const proof=read(`${OUT}/progress.json`);validate(proof);
  assert.equal(fingerprint(inventory()),proof.source_fingerprint);
  read(`${OUT}/manifest.json`).artifacts.forEach(verifyArtifact);
  read(`${OUT}/baseline.json`).protected.forEach(verifyArtifact);
  const gate={day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',at:new Date().toISOString(),
    source_fingerprint:proof.source_fingerprint,counts:proof.counts,open_binding_count:52,
    defect_closed:'D116-P03_WIDGET_PLUGIN_BOUNDARY',st16_credit:0,native:'NOT_RUN',review:'SELF_CHECK',next_day_started:false,
    proof:ref(`${OUT}/progress.json`),manifest:ref(`${OUT}/manifest.json`),report:ref(report),checkpoint:ref(checkpoint),
    acceptance:ref(`${OUT}/acceptance-validation.json`),provenance:ref(`${OUT}/provenance-validation.json`),cleanup:ref(`${OUT}/cleanup-validation.json`),apk:proof.apk};
  const gatePath='docs/management/gates/D116-PROGRESS-20261015-R12.json';
  fs.writeFileSync(path.join(ROOT,gatePath),JSON.stringify(gate,null,2)+'\n',{flag:'wx'});
  const stable=[...Object.values(gate).filter(v=>v&&typeof v==='object'&&v.path),
    ref(gatePath),ref('docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md'),
    ...['gallery-progress-r12.mjs','gallery-progress-r12.test.mjs','gallery-baseline-r12.mjs'].map(p=>ref(`scripts/qa/day116/${p}`)),
    ...['gallery-validator-corrected-r12','gallery-publish-corrected-r12'].flatMap(n=>['result.json','stdout.log','stderr.log'].map(s=>ref(`${OUT}/${n}.${s}`)))];
  stable.forEach(verifyArtifact);
  write('publication-seal.json',{at:new Date().toISOString(),decision:'PASS',scope:'Publication integrity only',day_acceptance:'BLOCKED',source_fingerprint:proof.source_fingerprint,stable_files:stable});
  console.log(JSON.stringify({publication:'PASS',day116:'BLOCKED',stable_files:stable.length}));
}
if(process.argv[2]==='verify') {
  const seal=read(`${OUT}/publication-seal.json`);seal.stable_files.forEach(verifyArtifact);
  read(`${OUT}/manifest.json`).artifacts.forEach(verifyArtifact);
  assert.equal(fingerprint(inventory()),seal.source_fingerprint);
  console.log(JSON.stringify({publication:'PASS',day116:'BLOCKED',stable_files:seal.stable_files.length}));
}
