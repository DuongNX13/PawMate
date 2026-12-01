import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from './evidence.mjs';
const OUT='output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r13';
const write=(p,d)=>fs.writeFileSync(path.join(ROOT,p),JSON.stringify(d,null,2)+'\n',{flag:'wx'});
const baseline=read(`${OUT}/baseline.json`);baseline.protected.forEach(verifyArtifact);
const files=inventory(),source_fingerprint=fingerprint(files),old=new Map(baseline.files.map(f=>[f.path,f]));
const delta=files.filter(f=>old.get(f.path)?.sha256!==f.sha256);
assert.deepEqual(delta.map(f=>f.path),['mobile/test/features/pets/day116_pet_upload_recovery_test.dart']);
assert(baseline.files.every(f=>files.some(n=>n.path===f.path)));
function command(name) {
  const c=read(`${OUT}/${name}.result.json`);assert.equal(c.exit_code,0);assert(c.finished_at);
  return {command:c,pins:['result.json','stdout.log','stderr.log'].map(s=>ref(`${OUT}/${name}.${s}`))};
}
function tests(name) {
  const c=command(name),events=fs.readFileSync(c.command.stdout,'utf8').split(/\r?\n/).flatMap(l=>{try{return[JSON.parse(l)];}catch{return[];}});
  assert.equal(events.filter(e=>e.type==='done').length,1);
  const rows=events.filter(e=>e.type==='testStart'&&!/^(loading |\()/.test(e.test.name)).map(e=>({name:e.test.name,...events.find(d=>d.type==='testDone'&&d.testID===e.test.id)}));
  assert(rows.every(t=>t.type==='testDone'&&t.result==='success'));
  return {...c,rows,passed:rows.filter(t=>!t.skipped).length,skipped:rows.filter(t=>t.skipped).map(t=>t.name)};
}
const focused=tests('pet-upload-witness-corrected-r13'),full=tests('full-final-r13'),analyze=command('analyze-final-r13');
const names=[1,1.3,2].map(n=>`D116 R13 P1-06 text${n.toFixed(1)} upload failure retry keeps partial pet and never creates twice`);
assert.equal(focused.passed,3);assert.deepEqual(focused.skipped,[]);
assert.equal(full.passed,1132);assert.deepEqual(full.skipped,['production logout revokes refresh and access tokens across sessions']);
for(const name of names) {assert(focused.rows.some(t=>t.name===name));assert(full.rows.some(t=>t.name===name&&!t.skipped));}
const captures=fs.readdirSync(path.join(ROOT,OUT,'captures-corrected')).sort();assert.equal(captures.length,27);
const matrix=read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261014-r10/progress/state-application-matrix.json');
const row=matrix.rows.find(r=>r.state_id==='ST-16'&&r.family_id==='P1-06');assert.equal(row.status,'REVIEW_REQUIRED');
row.supplemental_proof={execution:'PASS_FUNCTIONAL_SLICE_ONLY',source_fingerprint,names,
  outcome:'Actual save -> one partial pet -> upload503 retains draft/id/photo -> same-id retry updates one record, same photo bytes, no duplicate create -> production list and draft cleared.',
  boundary:'Declared PetApi/in-memory repository; real widgets/providers/router and fixture PNG bytes; no native/backend/cloud proof.',
  remaining:'SRS row19 dedicated retry/remove-media CTA parity unresolved: current action updates/saves profile; not full ST16 acceptance.',evidence:captures.map(p=>ref(`${OUT}/captures-corrected/${p}`))};
matrix.current_source_fingerprint=source_fingerprint;matrix.historical_receipts_require_final_equivalence=true;
write(`${OUT}/source.json`,{at:new Date().toISOString(),files,delta,source_fingerprint,production_delta:[],protected_verified:baseline.protected.length});
write(`${OUT}/state-application-matrix.json`,matrix);
const coverage=fs.readFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),'utf8').split(/\r?\n/).filter(l=>l.startsWith('DA:')).map(l=>Number(l.split(',')[1]));
fs.copyFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),path.join(ROOT,OUT,'lcov.info'),fs.constants.COPYFILE_EXCL);
const proof={day:116,decision:'BLOCKED',kind:'PROGRESS_NOT_EXIT',source_fingerprint,production_delta:[],next_day_started:false,
  full:{passed:full.passed,failed:0,skipped:full.skipped},focused:{passed:3,failed:0,skipped:0,names},analyze_exit:analyze.command.exit_code,
  counts:matrix.counts,open_binding_count:52,st16_closed:false,defect_closed:'D116-P03_WIDGET_SCOPE_IN_R12',native:'NOT_RUN',review:'SELF_CHECK',
  build:{decision:'REUSED_PRODUCTION_UNCHANGED',basis:baseline.predecessor,apk:ref('output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r12/production-debug.apk')},
  coverage:{hit:coverage.filter(Boolean).length,total:coverage.length,percent:coverage.filter(Boolean).length/coverage.length*100},
  provenance:'PASS',cleanup:'PASS',cleanup_basis:'No new runtime/remote resource; test processes terminal; production protected unchanged.'};
assert.equal(proof.counts.tested,93);assert.equal(proof.counts.review_required,51);assert.equal(proof.counts.reconciliation_required,1);
write(`${OUT}/progress.json`,proof);
const checkpoint=process.argv[2],report='docs/qa/day116/DAY116_CONTINUATION_20261015_R13.md';
assert(/^Knowledge log\/knowledge_[0-9_-]+\.md$/.test(checkpoint));
for(const p of [report,checkpoint]) {
  const text=fs.readFileSync(path.join(ROOT,p),'utf8');assert(!text.includes('TODO:'));
  for(const m of text.matchAll(/\]\(<([A-Z]:\/[^>]+)>\)/g))assert(fs.existsSync(m[1]));
}
const artifacts=[...full.pins,...focused.pins,...analyze.pins,...captures.map(p=>ref(`${OUT}/captures-corrected/${p}`)),
  ...['source.json','state-application-matrix.json','progress.json','lcov.info','baseline.json','first-failure.md'].map(p=>ref(`${OUT}/${p}`)),
  ref(report),ref(checkpoint),ref('scripts/qa/day116/upload-progress-r13.mjs'),ref('scripts/qa/day116/upload-baseline-r13.mjs'),proof.build.apk];
artifacts.forEach(verifyArtifact);write(`${OUT}/manifest.json`,{at:new Date().toISOString(),source_fingerprint,artifacts});
const gate={...proof,report:ref(report),checkpoint:ref(checkpoint),manifest:ref(`${OUT}/manifest.json`),proof:ref(`${OUT}/progress.json`),matrix:ref(`${OUT}/state-application-matrix.json`)};
write('docs/management/gates/D116-PROGRESS-20261015-R13.json',gate);
const stable=[ref('docs/management/gates/D116-PROGRESS-20261015-R13.json'),ref(`${OUT}/manifest.json`),ref('docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md'),...artifacts];
stable.forEach(verifyArtifact);assert.equal(fingerprint(inventory()),source_fingerprint);
write(`${OUT}/publication-seal.json`,{decision:'PASS',scope:'Progress integrity only',day_acceptance:'BLOCKED',source_fingerprint,stable_files:stable});
console.log(JSON.stringify({publication:'PASS',day116:'BLOCKED',full:full.passed,open_binding_count:52,source_fingerprint,coverage:proof.coverage}));
