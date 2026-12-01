import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from './evidence.mjs';
import {NAV,OUT} from './navigation-closure.mjs';

export const NEW_BINDINGS=[['ST-11','P1-13'],['ST-12','P1-13'],['ST-12','P1-06'],
  ['ST-12','P1-11'],['ST-11','P2-07'],['ST-12','P2-07'],['ST-11','P2-16'],['ST-12','P2-16']];
const key=r=>`${r.state_id}/${r.family_id}/${r.phase}`;
const counts=rows=>({total:rows.length,tested:rows.filter(r=>r.status==='TESTED').length,
  not_applicable_verified:rows.filter(r=>r.status==='NOT_APPLICABLE_VERIFIED').length,
  review_required:rows.filter(r=>r.status==='REVIEW_REQUIRED').length,
  reconciliation_required:rows.filter(r=>r.status==='RECONCILIATION_REQUIRED').length});
const expectedRed='D116 C05 actual Rescue nav glyphs at 320 text1.3';
export function validateProgress(d) {
  assert.equal(d.day,116);assert.equal(d.kind,'PROGRESS_NOT_EXIT');
  assert.equal(d.decision,'BLOCKED');assert.equal(d.next_day_started,false);
  assert.equal(d.review,'SELF_CHECK');assert.equal(d.native,'NOT_RUN');
  assert.match(d.source_fingerprint,/^[a-f0-9]{64}$/);
  assert.equal(d.rows.length,150);assert.equal(new Set(d.rows.map(key)).size,150);
  assert.deepEqual(d.counts,counts(d.rows));
  assert.deepEqual(d.counts,{total:150,tested:93,not_applicable_verified:5,review_required:51,reconciliation_required:1});
  assert.equal(d.open_binding_count,52);
  assert.deepEqual(d.production_allowlist,[NAV]);assert.deepEqual(d.production_delta,[NAV]);
  assert.equal(d.nav.red.exit_code,1);assert.deepEqual(d.nav.red.failed,[expectedRed]);
  assert.equal(d.nav.green.exit_code,0);assert.deepEqual(d.nav.green.failed,[]);
  assert.equal(d.nav.actual_rescue_cases,3);assert.equal(d.nav.adaptive_cases,81);
  assert.equal(d.nav.original_assets_colors_routes_proven,true);
  assert.equal(d.full.exit_code,0);assert.deepEqual(d.full.failed,[]);
  assert.deepEqual(d.full.skipped,['production logout revokes refresh and access tokens across sessions']);
  assert.deepEqual(d.full.skip_reasons,['Requires the local PawMate backend and seeded mobile E2E account.']);
  assert(d.full.passed>1000);
  assert.equal(d.analyze.exit_code,0);assert.equal(d.build.exit_code,0);
  assert.equal(d.new_bindings.length,8);
  assert.deepEqual(d.new_bindings.map(b=>`${b.state_id}/${b.family_id}`).sort(),NEW_BINDINGS.map(b=>b.join('/')).sort());
  for(const b of d.new_bindings) {
    assert.equal(b.source_fingerprint,d.source_fingerprint);
    assert.equal(b.execution,'PASS');assert.equal(b.current_full_named_results,'PASS');
    assert.equal(b.scope,'WIDGET_WITH_DECLARED_DOUBLES');
    assert.equal(b.test_names.length,3);assert.equal(new Set(b.test_names).size,3);
    assert.deepEqual(b.text_scales,[1,1.3,2]);assert(b.outcome&&b.outcome.length>25);
    assert.equal(b.basis_verified,true);assert(b.media_count>=6);
    const r=d.rows.find(r=>r.state_id===b.state_id&&r.family_id===b.family_id);
    assert(r);assert.equal(r.status,'TESTED');assert.equal(r.proof.source_fingerprint,d.source_fingerprint);
    assert(r.evidence.length>=6);
  }
  assert.equal(d.cleanup.decision,'PASS');assert.equal(d.provenance.decision,'PASS');
  return {decision:'PASS',scope:'Progress structural consistency only',day_acceptance:'BLOCKED'};
}

function execution(name) {
  const command=read(`${OUT}/${name}.result.json`);
  assert(command.finished_at&&Date.parse(command.finished_at)>=Date.parse(command.started_at));
  const events=fs.readFileSync(command.stdout,'utf8').split(/\r?\n/).flatMap(l=>{try{return [JSON.parse(l)];}catch{return [];}});
  assert.equal(events.filter(e=>e.type==='done').length,1,`${name}: no terminal event`);
  const suites=new Map(events.filter(e=>e.type==='suite').map(e=>[e.suite.id,e.suite.path]));
  const tests=events.filter(e=>e.type==='testStart'&&!/^(loading |\()/.test(e.test.name))
    .map(e=>({name:e.test.name,suite:suites.get(e.test.suiteID),...events.find(d=>d.type==='testDone'&&d.testID===e.test.id)}));
  assert(tests.length&&tests.every(t=>t.type==='testDone'));
  return {command,tests,pins:['result.json','stdout.log','stderr.log'].map(s=>ref(`${OUT}/${name}.${s}`)),
    summary:{exit_code:command.exit_code,passed:tests.filter(t=>t.result==='success'&&!t.skipped).length,
      failed:tests.filter(t=>t.result!=='success').map(t=>t.name),skipped:tests.filter(t=>t.skipped).map(t=>t.name),
      skip_reasons:events.filter(e=>e.type==='print'&&e.message.startsWith('Skip: ')).map(e=>e.message.slice(6).trim())}};
}
function command(name) {
  const c=read(`${OUT}/${name}.result.json`);assert.equal(c.exit_code,0);assert(c.finished_at);
  return {value:c,pins:['result.json','stdout.log','stderr.log'].map(s=>ref(`${OUT}/${name}.${s}`))};
}
const ownerSpecs={
  'P1-06':['06_Pet_Form','mobile/lib/features/pets/presentation/create_pet_screen.dart','Actual save fails with no record; entered name and valid draft persist; retry unchanged payload stores one pet, clears draft and displays the pet in production list. IME300.'],
  'P1-11':['11_Write_Review','mobile/lib/features/vets/presentation/vet_detail_screen.dart','Actual submit503 preserves rating, reason and body; retry same payload creates one review, closes modal and displays exact review preview in original clinic. IME250.'],
  'P1-13':['13_Add_Health_Event','mobile/lib/features/health/presentation/add_health_event_screen.dart','Actual failed save commits zero records; retry retains clinic/note/type/date/time, stores one record and displays it on production health timeline. IME300; retry CTA fully within viewport.'],
  'P2-07':['07_Case_Status_Update','mobile/lib/features/rescue/presentation/rescue_status_screen.dart','Actual status save503 keeps confirmation and pending idempotency key, zero commits; retry same key/version commits one found status and opens same case detail route. Detail destination is a declared stub.'],
  'P2-16':['16_Profile_Controls','mobile/lib/features/profile/presentation/profile_controls_screen.dart','Actual account toggle fails with zero commits and last-confirmed settings retained; retry exact same update payload commits once and shows persisted switch feedback. Not an unsaved-draft retention claim.'],
};
export function publish() {
  const baseline=read(`${OUT}/baseline.json`),candidate=read(`${OUT}/candidate-lint-corrected.json`);
  assert.equal(fingerprint(inventory()),candidate.source_fingerprint,'Execution source changed');
  candidate.files.forEach(verifyArtifact);baseline.protected.forEach(verifyArtifact);
  verifyArtifact(baseline.predecessor);verifyArtifact(baseline.predecessor_seal);
  const matrix=structuredClone(read(`${OUT}/matrix-initial.json`)),identity=matrix.rows.map(key).sort();
  const full=execution('full-lint-corrected-r10'),focused=execution('focused-final-r10'),red=execution('nav-pre-fix-red-r10');
  assert.equal(focused.command.exit_code,0);assert.equal(full.command.exit_code,0);
  for(const t of focused.tests)assert(full.tests.some(n=>n.name===t.name&&n.suite===t.suite&&n.result==='success'&&!n.skipped),`Not in final full: ${t.name}`);
  const analyze=command('analyze-corrected-r10'),build=command('build-final-r10');
  const validator=command('navigation-validator-final-r10');
  const validatorLog=fs.readFileSync(validator.value.stdout,'utf8');
  assert(/tests 66\b/.test(validatorLog)&&/pass 66\b/.test(validatorLog)&&/fail 0\b/.test(validatorLog),'Final scoped validator results incomplete');
  const media=fs.readdirSync(path.join(ROOT,OUT,'final-captures')).filter(n=>n.endsWith('.json'))
    .map(n=>({base:n.slice(0,-5),data:read(`${OUT}/final-captures/${n}`)}));
  const source=fingerprint(candidate.files),srs=read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261014-r9/srs-all-owners.json');
  const newBindings=NEW_BINDINGS.map(([state_id,family_id])=>{
    const tests=focused.tests.filter(t=>t.name.startsWith('D116 R10 ')&&t.name.includes(family_id));
    assert.equal(tests.length,3);assert(tests.every(t=>t.result==='success'&&!t.skipped));
    const captures=media.filter(m=>tests.some(t=>t.name===m.data.test));
    assert(captures.length>=6);assert(captures.every(m=>m.data.width===320&&m.data.height===568));
    for(const t of tests)assert(captures.filter(m=>m.data.test===t.name).length>=2);
    const [sheet,owner,outcome]=ownerSpecs[family_id];const basis=srs.find(b=>b.sheet===sheet);assert(basis);
    assert.equal(ref(basis.workbook).sha256,basis.sha256);const excerpts=basis.rows.filter(r=>[6,58].includes(r.row));assert.equal(excerpts.length,2);
    const proof={state_id,family_id,execution:'PASS',source_fingerprint:source,scope:'WIDGET_WITH_DECLARED_DOUBLES',
      test_names:tests.map(t=>t.name),text_scales:[1,1.3,2],current_full_named_results:'PASS',outcome,
      basis_verified:true,media_count:captures.length,basis:{sheet,workbook:ref(basis.workbook),excerpts},
      regression_fix_claim:'NONE: characterization/recovery proof, not a new product bug fix'};
    const row=matrix.rows.find(r=>r.state_id===state_id&&r.family_id===family_id);assert.equal(row.status,'REVIEW_REQUIRED');
    Object.assign(row,{status:'TESTED',reason:outcome,proof,evidence:[ref(owner),ref(basis.workbook),
      ...new Set(tests.map(t=>'mobile/'+t.suite.replaceAll('\\','/').split('/mobile/')[1])).values()].map(p=>typeof p==='string'?ref(p):p)});
    row.evidence.push(...focused.pins,...full.pins,...captures.flatMap(m=>['png','json','semantics.txt'].map(s=>ref(`${OUT}/final-captures/${m.base}.${s}`))));
    return proof;
  });
  assert.deepEqual(matrix.rows.map(key).sort(),identity);
  // Keep historical pictures historical; fresh named results do not recreate
  // screenshots or extend their visual claim after the shared navigation fix.
  const historical=matrix.rows.filter(r=>r.status==='TESTED'&&!newBindings.some(b=>b.state_id===r.state_id&&b.family_id===r.family_id)).map(r=>{
    r.evidence.forEach(verifyArtifact);
    const names=new Set((r.proof?.test_names??[]));
    for(const pin of r.evidence.filter(p=>p.path.endsWith('.json')&&!p.path.endsWith('.result.json'))) {
      const data=read(pin.path);if(typeof data.test==='string')names.add(data.test);
    }
    const matched=[...names].filter(name=>full.tests.some(t=>t.name===name&&t.result==='success'&&!t.skipped));
    return {state_id:r.state_id,family_id:r.family_id,names:[...names],matched,
      behavioral_reexecution:matched.length&&matched.length===names.size?'NAMED_RESULTS_PASS':'TRACE_REVIEW_REQUIRED',
      visual:'HISTORICAL_NOT_RECAPTURED',source_boundaries:'Production owners/data/router unchanged except allowed shared navigation; no blanket visual equivalence claim.'};
  });
  const coverage=fs.readFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),'utf8').split(/\r?\n/);
  const sum=k=>coverage.filter(l=>l.startsWith(k+':')).reduce((n,l)=>n+Number(l.slice(3)),0);
  const document={day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',at:new Date().toISOString(),
    source_fingerprint:source,counts:counts(matrix.rows),rows:matrix.rows,open_binding_count:52,next_day_started:false,
    production_allowlist:[NAV],production_delta:candidate.delta.filter(f=>!f.path.startsWith('mobile/test/')).map(f=>f.path),
    review:'SELF_CHECK',native:'NOT_RUN',new_bindings:newBindings,
    nav:{defect:'D116-P02',decision:'CLOSED_WITH_RED_GREEN',red:red.summary,green:focused.summary,
      actual_rescue_cases:focused.tests.filter(t=>t.name.startsWith('D116 C05 actual Rescue nav')).length,
      adaptive_cases:focused.tests.filter(t=>t.name.startsWith('D116 adaptive nav ')).length,
      original_assets_colors_routes_proven:true,evidence:[...red.pins,...focused.pins]},
    full:full.summary,analyze:analyze.value,build:build.value,validator:validator.value,
    coverage:{hit:sum('LH'),total:sum('LF'),percent:100*sum('LH')/sum('LF')},
    provenance:{decision:'PASS',protected_verified:baseline.protected.length,original_gate_unchanged:true},
    cleanup:{decision:'PASS',scope:'All named local command results terminal; no native/cloud/account/DB resources created. No global process cleanup required.'}};
  const validated=validateProgress(document);
  const apk=ref('mobile/build/app/outputs/flutter-apk/app-debug.apk');
  const apkPath=`${OUT}/production-debug.apk`;assert(!fs.existsSync(path.join(ROOT,apkPath)));
  fs.copyFileSync(path.join(ROOT,apk.path),path.join(ROOT,apkPath),fs.constants.COPYFILE_EXCL);
  assert.equal(ref(apkPath).sha256,apk.sha256);
  const folder=`${OUT}/progress`;assert(!fs.existsSync(path.join(ROOT,folder)));fs.mkdirSync(path.join(ROOT,folder));
  const write=(n,v)=>fs.writeFileSync(path.join(ROOT,folder,n),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
  matrix.counts=document.counts;matrix.current_source_fingerprint=source;
  write('state-application-matrix.json',matrix);write('progress-validation.json',validated);
  write('historical-equivalence.json',{rows:historical,limits:'Fresh named behavior results only; historical media not promoted to current visual proof.'});
  write('source.json',candidate);write('proof.json',document);write('quality.json',{full:document.full,analyze:document.analyze,build:document.build,validator:document.validator,coverage:document.coverage,
    dependency_audit:'NOT_RERUN: no dependency/infra change; protected lockfile',complexity_gate:'Not executed: no repository-native Dart complexity gate found; not claimed PASS'});
  write('acceptance-validation.json',{decision:'BLOCKED',counts:document.counts,open_binding_count:52,defects:[],
    obligations:'Remaining owner proofs, ST03/P101 reconciliation, final visual/source-equivalence and36reference verification; not Day PASS.',next_day_started:false});
  write('provenance-validation.json',document.provenance);write('cleanup-validation.json',document.cleanup);
  write('apk.json',{copy:ref(apkPath),compiled:apk,native_execution:'NOT_RUN'});
  const pins=[...new Map([...matrix.rows.flatMap(r=>r.evidence),...red.pins,...focused.pins,...full.pins,...analyze.pins,...build.pins,...validator.pins,
    ref('scripts/qa/day116/navigation-progress.mjs'),ref(`${OUT}/candidate-lint-corrected.json`),ref(`${OUT}/baseline.json`),ref('mobile/coverage/lcov.info')].map(p=>[p.path,p])).values()];
  pins.forEach(verifyArtifact);write('pins.json',{files:pins});
  console.log(JSON.stringify({output:folder,source,counts:document.counts,full:full.summary,nav:document.nav.decision,acceptance:'BLOCKED'}));
}
if(process.argv[2]==='publish')publish();
