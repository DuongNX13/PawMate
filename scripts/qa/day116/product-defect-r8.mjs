import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {REL,fingerprint} from './evidence.mjs';
import {verifyArtifact} from '../day115/validate.mjs';

const FILE='mobile/test/features/rescue/day116_map_location_recovery_test.dart';
const destination=`${REL}/product-defect-r8`;
const text=p=>fs.readFileSync(path.join(ROOT,p),'utf8');

export function checkFailure(raw,exit) {
  assert.equal(exit,1,'A failed witness cannot be published as success');
  const events=raw.split(/\r?\n/).filter(l=>l.startsWith('{')).map(l=>JSON.parse(l));
  const starts=events.filter(e=>e.type==='testStart'&&e.test.name.startsWith('D116 ST-15 P2-05'));
  assert.equal(starts.length,3);
  for(const scale of ['1.0','1.3','2.0']) {
    const matching=starts.filter(e=>e.test.name===`D116 ST-15 P2-05 permission retry text${scale}`);
    assert.equal(matching.length,1);
    const id=matching[0].test.id;
    const done=events.filter(e=>e.type==='testDone'&&e.testID===id);
    assert.equal(done.length,1);assert.equal(done[0].result,'error');assert.equal(done[0].skipped,false);
    const messages=events.filter(e=>e.type==='print'&&e.testID===id).map(e=>e.message).join('\n');
    assert(messages.includes('control bounds'));
    assert(messages.includes('rescue-map-location-retry'));
    assert(messages.includes('_HitTestableWidgetFinder:<Found 0 widgets'));
  }
  assert.equal(events.filter(e=>e.type==='done').length,1);
  assert.equal(events.find(e=>e.type==='done').success,false);
  return {executed:3,failed:3,passed:0,skipped:0,scales:[1,1.3,2],viewport:'320x568'};
}

export async function publish() {
  assert(!fs.existsSync(path.join(ROOT,destination)),'Fresh evidence directory required');
  const priorPath=`${REL}/application-review-r7`,prior=read(`${priorPath}/source-final.json`);
  const files=inventory(),old=new Map(prior.files.map(r=>[r.path,r]));
  assert.equal(files.length,prior.files.length+1);
  assert(prior.files.every(r=>files.some(f=>f.path===r.path&&f.sha256===r.sha256)));
  const added=files.filter(r=>!old.has(r.path));assert.deepEqual(added.map(r=>r.path),[FILE]);
  const run=read(`${REL}/map-location-r8-first-failure-capture.result.json`);
  const proof=checkFailure(text(path.relative(ROOT,run.stdout)),run.exit_code);
  const analyze=read(`${REL}/analyze-application-r8-defect.result.json`);assert.equal(analyze.exit_code,0);
  const names=['map-location-r8','map-location-r8-import-fixed','map-location-r8-first-failure-capture','analyze-application-r8-defect'];
  const pins=[ref(FILE),ref('mobile/lib/features/rescue/presentation/rescue_map_screen.dart'),ref(`${REL}/contract.json`),
    ...names.flatMap(n=>['result.json','stdout.log','stderr.log'].map(s=>ref(`${REL}/${n}.${s}`))),
    ...['1-0','1-3','2-0'].flatMap(s=>['png','json','semantics.txt'].map(ext=>ref(`${REL}/map-location-r8-first-failure-captures/D116-ST15-P205-text${s}.${ext}`))),
    ref(`${priorPath}/state-application-matrix.json`),ref(`${priorPath}/source-final.json`),
    ref(`${REL}/first-failure/map-location-r8-before-provider-import.dart`),
    ref(`${REL}/first-failure/map-location-r8-hit-test-first.dart`),
    ref(`${REL}/first-failure/rescue-home-r7-skeleton-recurring-final.dart`),
    ref(`${REL}/full-application-r7-skeleton-fixed.result.json`),
    ref(`${REL}/full-application-r7-skeleton-fixed.stdout.log`),
  ];
  const baseline=read(`${REL}/baseline.json`);verifyArtifact(baseline.dependency);
  for(const p of baseline.checked_seal.files) {
    const saved=baseline.before.find(b=>b.original.path===p.path);
    if(saved){assert.equal(saved.backup.sha256,p.sha256);verifyArtifact(saved.backup);}else verifyArtifact(p);
  }
  const source=fingerprint(files);
  pins.forEach(verifyArtifact);await new Promise(r=>setTimeout(r,250));pins.forEach(verifyArtifact);
  assert.equal(fingerprint(inventory()),source);
  const matrix=structuredClone(read(`${priorPath}/state-application-matrix.json`));
  const row=matrix.rows.find(r=>r.state_id==='ST-15'&&r.family_id==='P2-05');assert.equal(row.status,'REVIEW_REQUIRED');
  Object.assign(row,{status:'PRODUCT_DEFECT',defect_id:'D116-P01',reason:'Location fallback Retry center is occluded by floating map tools at all three font scales. Recovery outcome not executed because reachability oracle fails.',proof:{...proof,kind:'WIDGET_WITH_DECLARED_DOUBLES',test_source:FILE,limits:['Location and canvas doubles, not Android permission/GPS/live tiles.','Other current-location control may call the same handler: no claim that all location recovery is dead.','Header/filter overlap at text2 observed separately; no second defect accepted without bounds oracle.']},evidence:pins});
  matrix.source_fingerprint=source;matrix.predecessor=ref(`${priorPath}/state-application-matrix.json`);
  matrix.counts={total:150,tested:80,review_required:63,reconciliation_required:6,product_defect:1};
  assert.equal(matrix.rows.filter(r=>r.status==='TESTED').length,80);
  assert.equal(matrix.rows.filter(r=>r.status==='REVIEW_REQUIRED').length,63);
  assert.equal(matrix.rows.filter(r=>r.status==='RECONCILIATION_REQUIRED').length,6);
  assert.equal(matrix.rows.filter(r=>r.status==='PRODUCT_DEFECT').length,1);
  fs.mkdirSync(path.join(ROOT,destination));
  const write=(name,value)=>fs.writeFileSync(path.join(ROOT,destination,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
  write('source-final.json',{fingerprint:source,files,added_since_r7:added,production_delta:0});
  write('state-application-matrix.json',matrix);
  write('acceptance-validation.json',{decision:'BLOCKED',day:116,defects:['D116-P01'],counts:matrix.counts,application_pending:70,proof,next_day_started:false,production_fix_authority:'NONE in Day116 test lane; separate deviation required.'});
  write('provenance-validation.json',{decision:'PASS',source_fingerprint:source,prior_source_unchanged:true,production_delta:0,original_gate_verified:baseline.dependency,stable_pins:pins,review_mode:'SELF_CHECK'});
  write('cleanup-validation.json',{decision:'PASS',scope:'Awaited local widget/Node commands; no emulator, cloud or background resource created.',settings_changed:false,external_writes:0,next_day_started:false});
  write('quality.json',{analyze_exit:0,focused_exit:1,focused_failed:3,current_full:'NOT_RUN: focused product witness is red; no green claim',last_passing_full:ref(`${REL}/full-application-r7-retry-only.result.json`),last_passing_full_count:980,existing_skips:['Requires the local PawMate backend and seeded mobile E2E account.'],unresolved_harness_branches:3,product_defects:1,native:'NOT_RUN',build:'REUSED_UNCHANGED_PRODUCTION_INPUTS',dependency_audit:'NOT_RERUN_NO_DEPENDENCY_CHANGE',lsp:'UNAVAILABLE_TYPESCRIPT_SERVER'});
  console.log(JSON.stringify({decision:'BLOCKED',counts:matrix.counts,source,proof,output:destination}));
}
if(import.meta.filename===path.resolve(process.argv[1]??'')&&process.argv[2]==='publish')await publish();
