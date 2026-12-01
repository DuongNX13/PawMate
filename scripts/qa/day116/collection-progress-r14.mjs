import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from './evidence.mjs';

export const OUT='output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r14';
export const TEST='mobile/test/features/day116_collection_recovery_test.dart';
export const SPECS=[
  {state:'ST-03',family:'P1-07',title:'home boundary and real create destination',prefix:'P107',outcome:'Held real PetApi list request: pending skeleton persists, no empty/stale CTA; completion renders returned pet in actual Home with one request.'},
  {state:'ST-04',family:'P1-07',title:'home boundary and real create destination',prefix:'P107',outcome:'Empty real Home -> actual Add pet CTA -> actual CreatePetScreen, correct returnTo and back stack, form fields present; no stale pet.'},
  {state:'ST-03',family:'P2-09',title:'pending skeleton resolves once into discovery',prefix:'P209',outcome:'Held AdoptionSource request: skeleton remains until completion, no stale item/actions; returned item replaces skeleton with one list request, no location request.'},
  {state:'UX-27',family:'DT-03',title:'empty requests opens real discovery',prefix:'DT03',outcome:'Empty requests -> actual discovery CTA -> production AdoptionSwipeDeckScreen, one list query and returned card, zero opt-in GPS calls; no load more.'},
  {state:'UX-28',family:'DT-10',title:'filter no results clears atomically',prefix:'DT10',outcome:'Sheet edits local -> Apply cat/age/distance -> real empty state hides old card/actions -> actual sheet Clear removes all filters/cursor/coordinates in one query, no extra GPS, returns card.'},
  {state:'UX-27',family:'P1-10',title:'empty reviews opens creation without load more',prefix:'P110',outcome:'Actual VetDetail empty review preview -> real review sheet hides load more even with cursor -> first-review CTA opens actual Write Review, accepts rating/body and enables submit; no pagination call.'},
];
export const names=s=>[1,1.3,2].map(scale=>`D116 R14 ${s.state} ${s.family} text${scale.toFixed(1)} ${s.title}`);
const key=r=>`${r.state_id}/${r.family_id}/${r.phase}`;
const counts=rows=>({total:rows.length,tested:rows.filter(r=>r.status==='TESTED').length,not_applicable_verified:rows.filter(r=>r.status==='NOT_APPLICABLE_VERIFIED').length,review_required:rows.filter(r=>r.status==='REVIEW_REQUIRED').length,reconciliation_required:rows.filter(r=>r.status==='RECONCILIATION_REQUIRED').length});
export function parseTests(log,exit) {
  assert.equal(exit,0);
  const events=log.split(/\r?\n/).flatMap(l=>{try{return[JSON.parse(l)];}catch{return[];}});
  const done=events.filter(e=>e.type==='done');assert.equal(done.length,1);assert.equal(done[0].success,true);
  const tests=events.filter(e=>e.type==='testStart'&&!/^(loading |\()/.test(e.test.name)).map(e=>{
    const ends=events.filter(d=>d.type==='testDone'&&d.testID===e.test.id);assert.equal(ends.length,1);
    return {name:e.test.name,...ends[0]};
  });
  assert(tests.length);assert(tests.every(t=>t.result==='success'));
  return {passed:tests.filter(t=>!t.skipped).map(t=>t.name),skipped:tests.filter(t=>t.skipped).map(t=>t.name),skip_reasons:events.filter(e=>e.type==='print'&&e.message.startsWith('Skip: ')).map(e=>e.message.slice(6).trim())};
}
export function validateProgress(d) {
  assert.equal(d.day,116);assert.equal(d.kind,'PROGRESS_NOT_EXIT');assert.equal(d.decision,'BLOCKED');
  assert.equal(d.next_day_started,false);assert.equal(d.native,'NOT_RUN');assert.equal(d.review,'SELF_CHECK');
  assert.match(d.source_fingerprint,/^[a-f0-9]{64}$/);assert.deepEqual(d.production_delta,[]);
  assert.deepEqual(d.source_delta,[TEST]);assert.equal(d.rows.length,150);
  assert.equal(new Set(d.rows.map(key)).size,150);assert.deepEqual(d.rows.map(key).sort(),d.original_identity.slice().sort());
  assert.deepEqual(d.counts,counts(d.rows));assert.deepEqual(d.counts,{total:150,tested:99,not_applicable_verified:5,review_required:45,reconciliation_required:1});
  assert.equal(d.open_binding_count,46);assert.equal(d.new_bindings.length,6);
  for(const s of SPECS) {
    const b=d.new_bindings.find(b=>b.state_id===s.state&&b.family_id===s.family);assert(b);
    assert.equal(b.source_fingerprint,d.source_fingerprint);assert.equal(b.execution,'PASS');assert.equal(b.basis_verified,true);
    assert.deepEqual(b.test_names,names(s));assert.deepEqual(b.text_scales,[1,1.3,2]);assert(b.media_count>=6);
    assert.equal(b.outcome,s.outcome);
    for(const n of b.test_names) {assert(d.focused.passed.includes(n));assert(d.full.passed.includes(n));}
    const r=d.rows.find(r=>r.state_id===s.state&&r.family_id===s.family);assert.equal(r.status,'TESTED');assert.equal(r.proof.source_fingerprint,d.source_fingerprint);
  }
  assert.equal(d.focused.passed.length,18);assert.deepEqual(d.focused.skipped,[]);
  assert.deepEqual(d.full.skipped,['production logout revokes refresh and access tokens across sessions']);
  assert.deepEqual(d.full.skip_reasons,['Requires the local PawMate backend and seeded mobile E2E account.']);
  assert.equal(d.full.passed.length,1150);assert.equal(d.analyze_exit,0);
  assert.equal(d.capture_triplets,42);assert.equal(d.cleanup,'PASS');assert.equal(d.provenance,'PASS');
  assert.equal(d.build.decision,'REUSED_PRODUCTION_UNCHANGED');
  assert.equal(d.st16_closed,false);assert.equal(d.historical_receipts_require_final_equivalence,true);
  return {decision:'PASS',scope:'Progress consistency only; not whole Day116 acceptance',day_acceptance:'BLOCKED'};
}
const write=(p,d)=>fs.writeFileSync(path.join(ROOT,p),JSON.stringify(d,null,2)+'\n',{flag:'wx'});
const command=name=>{
  const c=read(`${OUT}/${name}.result.json`);assert.equal(c.exit_code,0);assert(c.finished_at);
  return {value:c,pins:['result.json','stdout.log','stderr.log'].map(s=>ref(`${OUT}/${name}.${s}`))};
};
export function publish(checkpoint) {
  const baseline=read(`${OUT}/baseline.json`);baseline.protected.forEach(verifyArtifact);
  const files=inventory(),source_fingerprint=fingerprint(files),before=new Map(baseline.files.map(f=>[f.path,f]));
  const delta=files.filter(f=>before.get(f.path)?.sha256!==f.sha256);assert.deepEqual(delta.map(f=>f.path),[TEST]);
  assert(baseline.files.every(f=>files.some(n=>n.path===f.path)));
  const focused=command('collections-extended-corrected-r14'),full=command('full-r14'),analyze=command('analyze-r14');
  const parse=c=>parseTests(fs.readFileSync(c.value.stdout,'utf8'),c.value.exit_code);
  const focusedResults=parse(focused),fullResults=parse(full);
  const captures=fs.readdirSync(path.join(ROOT,OUT,'captures-extended-corrected')).sort();assert.equal(captures.length,126);
  const captureRows=captures.filter(f=>f.endsWith('.json')).map(f=>{
    const relative=`${OUT}/captures-extended-corrected/${f}`,c=read(relative);
    assert.equal(c.width,320);assert.equal(c.height,568);assert.equal(c.capture_strategy,'app-root-overlay-composite');
    assert(focusedResults.passed.includes(c.test));
    const stem=relative.slice(0,-5),png=ref(`${stem}.png`),sem=ref(`${stem}.semantics.txt`);
    assert.equal(png.bytes,c.bytes);assert(sem.bytes>10);
    return {test:c.test,pins:[ref(relative),png,sem]};
  });
  const matrix=structuredClone(read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r13/state-application-matrix.json'));
  const identity=matrix.rows.map(key),contract=read('output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/contract.json');
  const new_bindings=SPECS.map(s=>{
    const r=matrix.rows.find(r=>r.state_id===s.state&&r.family_id===s.family);assert.equal(r.status,'REVIEW_REQUIRED');
    const test_names=names(s),media=captureRows.filter(c=>test_names.includes(c.test)).flatMap(c=>c.pins);
    assert(media.length>=18);const requirement=contract.rows.find(r=>r.id===s.state);assert(requirement);
    const proof={state_id:s.state,family_id:s.family,execution:'PASS',scope:'WIDGET_WITH_DECLARED_DOUBLES',source_fingerprint,test_names,text_scales:[1,1.3,2],outcome:s.outcome,basis_verified:true,media_count:media.filter(m=>m.path.endsWith('.png')).length,basis:requirement.basis,visual_review:'SELF_CHECK original text2 images and head/tail scroll evidence; final Figma/source equivalence still required.'};
    Object.assign(r,{status:'TESTED',reason:s.outcome,proof,evidence:[...media,...focused.pins,...full.pins,ref(TEST)]});return proof;
  });
  matrix.counts=counts(matrix.rows);matrix.current_source_fingerprint=source_fingerprint;matrix.historical_receipts_require_final_equivalence=true;
  const proof={day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',next_day_started:false,review:'SELF_CHECK',native:'NOT_RUN',source_fingerprint,production_delta:[],source_delta:delta.map(f=>f.path),rows:matrix.rows,original_identity:identity,counts:matrix.counts,open_binding_count:46,new_bindings,focused:focusedResults,full:fullResults,analyze_exit:analyze.value.exit_code,capture_triplets:42,cleanup:'PASS',provenance:'PASS',st16_closed:false,historical_receipts_require_final_equivalence:true,build:{decision:'REUSED_PRODUCTION_UNCHANGED',apk:ref('output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r12/production-debug.apk')},first_failures:ref(`${OUT}/first-failures.md`)};
  proof.build.apk&&verifyArtifact(proof.build.apk);const validation=validateProgress(proof);
  const report='docs/qa/day116/DAY116_CONTINUATION_20261015_R14.md';
  assert(/^Knowledge log\/knowledge_[0-9_-]+\.md$/.test(checkpoint));
  for(const p of [report,checkpoint]) {const t=fs.readFileSync(path.join(ROOT,p),'utf8');assert(!t.includes('TODO:'));for(const m of t.matchAll(/\]\(<([A-Z]:\/[^>]+)>\)/g))assert(fs.existsSync(m[1]));}
  write(`${OUT}/source.json`,{at:new Date().toISOString(),files,source_fingerprint,delta,production_delta:[]});
  write(`${OUT}/state-application-matrix.json`,matrix);write(`${OUT}/progress.json`,proof);write(`${OUT}/progress-validation.json`,validation);
  const coverage=fs.readFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),'utf8').split(/\r?\n/).filter(l=>l.startsWith('DA:')).map(l=>Number(l.split(',')[1]));
  fs.copyFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),path.join(ROOT,OUT,'lcov.info'),fs.constants.COPYFILE_EXCL);
  const coverageResult={hit:coverage.filter(Boolean).length,total:coverage.length,percent:coverage.filter(Boolean).length/coverage.length*100};
  write(`${OUT}/coverage.json`,coverageResult);
  const evidence=[...focused.pins,...full.pins,...analyze.pins,...captures.map(f=>ref(`${OUT}/captures-extended-corrected/${f}`)),...['baseline.json','source.json','state-application-matrix.json','progress.json','progress-validation.json','first-failures.md','lcov.info','coverage.json','validator-r14.result.json','validator-r14.stdout.log','validator-r14.stderr.log'].map(f=>ref(`${OUT}/${f}`)),ref(report),ref(checkpoint),ref(TEST),ref('scripts/qa/day116/collection-progress-r14.mjs'),ref('scripts/qa/day116/collection-progress-r14.test.mjs'),ref('scripts/qa/day116/collection-baseline-r14.mjs'),proof.build.apk];
  evidence.forEach(verifyArtifact);assert.equal(read(`${OUT}/validator-r14.result.json`).exit_code,0);
  write(`${OUT}/manifest.json`,{at:new Date().toISOString(),source_fingerprint,artifacts:evidence});
  const gate={day:116,decision:'BLOCKED',kind:'PROGRESS_NOT_EXIT',source_fingerprint,counts:proof.counts,open_binding_count:46,new_tested_bindings:6,new_owner_executions:18,full:{passed:fullResults.passed.length,failed:0,skipped:fullResults.skipped},analyze_exit:0,coverage:coverageResult,build:proof.build,next_day_started:false,st16_closed:false,historical_receipts_require_final_equivalence:true,review:'SELF_CHECK',native:'NOT_RUN',report:ref(report),checkpoint:ref(checkpoint),proof:ref(`${OUT}/progress.json`),manifest:ref(`${OUT}/manifest.json`)};
  write('docs/management/gates/D116-PROGRESS-20261015-R14.json',gate);
  const stable=[...evidence,ref(`${OUT}/manifest.json`),ref('docs/management/gates/D116-PROGRESS-20261015-R14.json'),ref('docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md')];stable.forEach(verifyArtifact);
  assert.equal(fingerprint(inventory()),source_fingerprint);write(`${OUT}/publication-seal.json`,{at:new Date().toISOString(),decision:'PASS',scope:'Progress artifact integrity only',day_acceptance:'BLOCKED',source_fingerprint,stable_files:stable});
  console.log(JSON.stringify({publication:'PASS',day116:'BLOCKED',counts:proof.counts,open:46,new_bindings:6,full:fullResults.passed.length,coverage:coverageResult,source_fingerprint}));
}
if(process.argv[2]==='publish')publish(process.argv[3]);
