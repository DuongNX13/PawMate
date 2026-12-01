import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {REL,fingerprint} from './evidence.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {validateClosure} from './validate.mjs';
export const FILE='mobile/test/features/rescue/rescue_home_live_screen_test.dart';
const text=p=>fs.readFileSync(path.resolve(ROOT,p),'utf8');
export function checkHome(source,raw,exit){
  assert.equal(exit,0);
  const events=raw.split(/\r?\n/).filter(l=>l.trim().startsWith('{')).map(l=>JSON.parse(l));
  const end=events.filter(e=>e.type==='done');assert.equal(end.length,1);assert.equal(end[0].success,true);
  assert(!events.some(e=>e.type==='error'));
  const starts=events.filter(e=>e.type==='testStart'&&!e.test.name.startsWith('loading '));
  assert.equal(starts.length,12);assert.equal(new Set(starts.map(e=>e.test.id)).size,12);
  const suites=new Map(events.filter(e=>e.type==='suite').map(e=>[e.suite.id,e.suite.path]));
  for(const e of starts){
    assert.equal(suites.get(e.test.suiteID)?.replace('D:/mp/PawMate/mobile/','mobile/'),FILE);
    const done=events.filter(d=>d.type==='testDone'&&d.testID===e.test.id);assert.equal(done.length,1);
    assert.equal(done[0].result,'success');assert.equal(done[0].skipped,false);assert.equal(done[0].hidden,false);
  }
  for(const state of ['ST-01','ST-02'])for(const scale of ['1.0','1.3','2.0']) {
    const name=`D116 ${state} P2-01 actual retry text${scale}`;
    assert.equal(starts.filter(e=>e.test.name===name).length,1,'Missing specific owner/state/scale');
  }
  assert(source.includes('final scale in [1.0, 1.3, 2.0]'));
  const retryStart=source.indexOf("testWidgets('D116 $state P2-01 actual retry text$scale'");assert(retryStart>=0);
  const retry=source.slice(retryStart,source.indexOf('\n      });',retryStart));
  for(const a of ["const Size(320, 568)","'NETWORK_OFFLINE' : 'SERVER_UNAVAILABLE'",
    "statusCode: state == 'ST-01' ? null : 503",'expect(source.calls, 1)',
    "expect(find.text('LuLu'), findsNothing)","find.widgetWithText(PawMateButton, 'Thử lại')",
    'expect(retry.hitTestable(), findsOneWidget)','greaterThanOrEqualTo(48)',
    'source.failure = null','await tester.tap(retry)','expect(source.calls, 2)',
    'expect(source.queries[1].species, source.queries[0].species)',
    'expect(source.queries[1].status, source.queries[0].status)',
    'expect(pet, findsOneWidget)',"expect(find.text('Chưa tải được ca cứu hộ'), findsNothing)",
    'expect(tester.getRect(find.byType(PawMateBottomNav)), navBefore)','expectNoFlutterOverflow(tester)'])assert(retry.includes(a),a);
  assert(!source.includes("testWidgets('D116 ST-03 P2-01 pending skeleton"),'Stopped skeleton recipe must remain archived, not active');
  return {executed:12,added_executions:6,applications:2,scales:[1,1.3,2],viewport:'320x568',navigation_geometry:'before/after exact rect equality',proof_kind:'WIDGET_WITH_DECLARED_DOUBLES'};
}
export async function publish(){
  const priorPath=`${REL}/application-review-r6`,dest=`${REL}/application-review-r7`;
  assert(!fs.existsSync(path.join(ROOT,dest)),'Fresh output required');
  const prior=read(`${priorPath}/source-final.json`),files=inventory(),old=new Map(prior.files.map(r=>[r.path,r]));
  assert.equal(files.length,prior.files.length);
  const delta=files.filter(r=>old.get(r.path)?.sha256!==r.sha256);assert.deepEqual(delta.map(r=>r.path),[FILE]);
  const backup=ref(`${REL}/before-rescue-r7/rescue_home_live_screen_test.dart`);assert.equal(backup.sha256,old.get(FILE).sha256);
  const names=['rescue-home-r7-retry-only','full-application-r7-retry-only','analyze-application-r7-retry-only'];
  const [run,full,analyze]=names.map(n=>read(`${REL}/${n}.result.json`));
  for(const r of [run,full,analyze])assert.equal(r.exit_code,0);
  const proof=checkHome(text(FILE),text(run.stdout),run.exit_code);
  const fullLog=text(full.stdout);assert(fullLog.includes('+980 ~1: All tests passed!'));
  const source=fingerprint(files),matrix=structuredClone(read(`${priorPath}/state-application-matrix.json`));
  const manifest=structuredClone(read(`${priorPath}/reference-execution-manifest.json`));
  const runPins=names.flatMap(n=>['result.json','stdout.log','stderr.log'].map(ext=>ref(`${REL}/${n}.${ext}`)));
  // Older test file evidence stays pinned to its exact preimage. New execution
  // adds the current source and terminal logs; it never rewrites old verdicts.
  const refresh=pins=>pins.flatMap(pin=>{
    if(pin.path!==FILE)return [pin];assert.equal(pin.sha256,backup.sha256);return [backup,ref(FILE),...runPins];
  });
  for(const row of matrix.rows)row.evidence=refresh(row.evidence);
  for(const row of manifest.rows){
    assert.notEqual(row.test_source,FILE,'Reference-body equivalence needed before reuse');
    row.evidence=refresh(row.evidence);row.source_fingerprint=source;
  }
  manifest.source_fingerprint=source;
  const captures=[];
  for(const state of ['ST-01','ST-02']){
    const row=matrix.rows.find(r=>r.state_id===state&&r.family_id==='P2-01');assert.equal(row.status,'REVIEW_REQUIRED');
    const media=['1-0','1-3','2-0'].flatMap(scale=>['png','json','semantics.txt'].map(ext=>ref(`${REL}/rescue-home-r7-retry-only-captures/D116-${state.replaceAll('-','')}-P201-text${scale}.${ext}`)));
    captures.push(...media);
    Object.assign(row,{status:'TESTED',reason:`${state==='ST-01'?'Offline/no HTTP status':'Server 503'} renders no synthetic case; actual Retry calls API twice, retains query and renders data with stable navigation.`,
      proof:{...proof,test_source:FILE,test_name:'D116 $state P2-01 actual retry text$scale',
        limits:['API boundary double, not live offline/network verification.','Viewport capture is scrolled; no whole-screen or TalkBack claim.','Capture shows active Rescue ellipsis at text1.3: needs glyph/semantic verification, not a declared product defect. Day114 text2 clipping concern was disproven by real-font metrics; exact rectangle equality alone is not visual/accessibility PASS.']},evidence:[ref(FILE),...runPins,...media]});
  }
  matrix.source_fingerprint=source;matrix.predecessor=ref(`${priorPath}/state-application-matrix.json`);
  matrix.counts={total:150,tested:matrix.rows.filter(r=>r.status==='TESTED').length,review_required:matrix.rows.filter(r=>r.status==='REVIEW_REQUIRED').length,reconciliation_required:matrix.rows.filter(r=>r.status==='RECONCILIATION_REQUIRED').length};
  assert.deepEqual(matrix.counts,{total:150,tested:80,review_required:64,reconciliation_required:6});
  const quality={...read(`${priorPath}/quality.json`),full_passed:980,unresolved_harness_branches:3};
  assert.deepEqual([...fullLog.matchAll(/Skip: (.+)/g)].map(m=>m[1].trim()),quality.declared_skips);
  let acceptance;try{acceptance=validateClosure(manifest,matrix.rows,quality);}catch(e){acceptance={decision:'PARTIAL',reason:e.message,application_pending:70,next_day_started:false};}assert.equal(acceptance.decision,'PARTIAL');
  const pins=[...new Map([...matrix.rows.flatMap(r=>r.evidence),...manifest.rows.flatMap(r=>r.evidence),...runPins].map(p=>[p.path,p])).values()];
  pins.forEach(verifyArtifact);await new Promise(resolve=>setTimeout(resolve,250));pins.forEach(verifyArtifact);
  assert.equal(fingerprint(inventory()),source,'Source changed during capture');
  const baseline=read(`${REL}/baseline.json`),base=new Map(baseline.files.map(r=>[r.path,r]));
  const allDeltas=files.filter(r=>base.get(r.path)?.sha256!==r.sha256);assert(allDeltas.every(r=>r.path.startsWith('mobile/test/')));
  assert(baseline.files.every(r=>files.some(n=>n.path===r.path)));verifyArtifact(baseline.dependency);
  for(const pin of baseline.checked_seal.files){const before=baseline.before.find(b=>b.original.path===pin.path);if(before){assert.equal(before.backup.sha256,pin.sha256);verifyArtifact(before.backup);}else verifyArtifact(pin);}
  fs.mkdirSync(path.join(ROOT,dest));const write=(name,value)=>fs.writeFileSync(path.join(ROOT,dest,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
  write('source-final.json',{fingerprint:source,files,deltas_from_r6:delta,production_delta:0});
  write('state-application-matrix.json',matrix);write('reference-execution-manifest.json',manifest);write('quality.json',quality);write('acceptance-validation.json',acceptance);
  write('provenance-validation.json',{decision:'PASS',source_fingerprint:source,source_files:files.length,entry_deltas:allDeltas,protected_production_delta:0,entry_seal_pins_verified:baseline.checked_seal.files.length,dependency:baseline.dependency});
  write('cleanup-validation.json',{decision:'PASS',scope:'Local awaited widget/Node commands only; no device/cloud resources created.',terminal_commands:3,stable_pins:pins.length,next_day_started:false});
  fs.copyFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),path.join(ROOT,dest,'lcov.info'),fs.constants.COPYFILE_EXCL);
  const lcov=text('mobile/coverage/lcov.info').split(/\r?\n/),sum=k=>lcov.filter(l=>l.startsWith(k+':')).reduce((a,l)=>a+Number(l.slice(3)),0);
  write('coverage-summary.json',{hit:sum('LH'),total:sum('LF'),percent:Number((100*sum('LH')/sum('LF')).toFixed(2))});
  write('proof-review.json',{mode:'SELF_CHECK',at:new Date().toISOString(),proof,captures,visual_review:'Six final Retry captures directly viewed at original resolution; scrolled checks only. Nav geometry locked. Active Rescue at text1.3 appears ellipsized: glyph/semantic validation outstanding; text2 intentional wrapping is not automatically clipping (Day114 closure). No whole-nav visual PASS.',stopped_branch:'ST03/P201 skeleton: recurrence after one correction; both failed full runs and final source archived; row remains REVIEW_REQUIRED.',history_preserved:true,production_writes:0,external_writes:0});
  console.log(JSON.stringify({counts:matrix.counts,acceptance,source,entry_deltas:allDeltas.length,output:dest}));
}
if(import.meta.filename===path.resolve(process.argv[1]??'')&&process.argv[2]==='publish')await publish();
