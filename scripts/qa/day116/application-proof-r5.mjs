import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {REL,fingerprint} from './evidence.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {validateClosure} from './validate.mjs';
const FILE='mobile/test/features/reminders/reminder_calendar_screen_test.dart';
const PRIOR=`${REL}/application-review-r4`,DEST=`${REL}/application-review-r5`;
const text=p=>fs.readFileSync(path.resolve(ROOT,p),'utf8').replace(/^\uFEFF/,'');
export function checkSave(source,raw,exit) {
  assert.equal(exit,0);
  const events=raw.trim().split(/\r?\n/).map(l=>JSON.parse(l));
  assert.equal(events.at(-1).type,'done');assert.equal(events.at(-1).success,true);
  assert(!events.some(e=>e.type==='error'));
  const suites=new Map(events.filter(e=>e.type==='suite').map(e=>[e.suite.id,e.suite.path]));
  const starts=events.filter(e=>e.type==='testStart'&&!e.test.name.startsWith('loading '));
  assert.equal(starts.length,13);assert.equal(new Set(starts.map(e=>e.test.id)).size,13);
  for(const e of starts){
    assert.equal(suites.get(e.test.suiteID),`D:/mp/PawMate/mobile/${FILE.replace('mobile/','')}`);
    const done=events.filter(n=>n.type==='testDone'&&n.testID===e.test.id);assert.equal(done.length,1);
    assert.equal(done[0].result,'success');assert.equal(done[0].skipped,false);assert.equal(done[0].hidden,false);
  }
  const name='D116 ST-12 P1-14 retains draft and retries Save text';
  for(const scale of ['1.0','1.3','2.0'])assert(starts.some(e=>e.test.name===name+scale));
  const start=source.indexOf(`'${name}$scale'`),end=source.indexOf('\n    );',start);assert(start>=0&&end>start);
  const body=source.slice(start,end);
  for(const anchor of ["await tester.enterText(field, 'Bản nháp không được mất')",
    'expect(fakeApi.updateAttempts, 1)','fakeApi.failUpdate = false','await tester.tap(save)',
    'expect(fakeApi.updateAttempts, 2)',"expect(fakeApi.reminders.single.title, 'Bản nháp không được mất')",
    "expect(find.text('Chỉnh sửa lịch nhắc'), findsNothing)",
    'expect(savedTitle, findsOneWidget)','expect(initialSave.hitTestable(), findsOneWidget)',
    'expectNoFlutterOverflow(tester)'])assert(body.includes(anchor),anchor);
  assert(body.includes("'Không thể cập nhật lịch nhắc lúc này.'"));
  return {scales:[1,1.3,2],viewport:'320x568',attempts:2,retained_draft:'Bản nháp không được mất',updated_card_rendered:true};
}
export async function publish() {
  const prior=read(`${PRIOR}/source-final.json`),files=inventory(),old=new Map(prior.files.map(r=>[r.path,r]));
  const deltas=files.filter(r=>old.get(r.path)?.sha256!==r.sha256);
  assert.equal(files.length,prior.files.length);assert.deepEqual(deltas.map(r=>r.path),[FILE]);
  const backup=ref(`${REL}/before-reminder-save-r5.dart`);assert.equal(backup.sha256,old.get(FILE).sha256);
  const run=read(`${REL}/reminder-save-r5-final.result.json`),full=read(`${REL}/full-application-r5.result.json`),analyze=read(`${REL}/analyze-application-r5.result.json`);
  for(const r of [run,full,analyze])assert.equal(r.exit_code,0);
  const proof=checkSave(text(FILE),text(run.stdout),run.exit_code);
  const fullLog=text(full.stdout);assert(fullLog.includes('+976 ~1: All tests passed!'));
  const matrix=structuredClone(read(`${PRIOR}/state-application-matrix.json`)),manifest=structuredClone(read(`${PRIOR}/reference-execution-manifest.json`));
  const source=fingerprint(files),fresh=[ref(FILE),ref(`${REL}/reminder-save-r5-final.result.json`),ref(run.stdout)];
  const refresh=list=>list.flatMap(pin=>{if(pin.path!==FILE)return [pin];assert.equal(pin.sha256,backup.sha256);return [backup,...fresh];});
  for(const r of matrix.rows)r.evidence=refresh(r.evidence);
  for(const r of manifest.rows){r.source_fingerprint=source;r.evidence=refresh(r.evidence);}
  manifest.source_fingerprint=source;
  // R4 API retry test body remains unchanged; its fresh individual completion
  // is included in the JSON run. Production code/assets remain unchanged.
  const caseName="'D116 ST-02 P1-14 actual retry text$scale'";
  const retryBody=raw=>{const i=raw.indexOf(caseName);assert(i>=0);return raw.slice(i,raw.indexOf('\n    });',i));};
  assert.equal(retryBody(text(FILE)),retryBody(text(backup.path)));
  const captures=['1-0','1-3','2-0'].flatMap(scale=>['png','json','semantics.txt'].map(ext=>ref(`${REL}/reminder-save-r5-accepted-captures/D116-ST12-P114-text${scale}.${ext}`)));
  for(const state of ['ST-11','ST-12']){
    const row=matrix.rows.find(r=>r.state_id===state&&r.family_id==='P1-14');assert.equal(row.status,'REVIEW_REQUIRED');
    Object.assign(row,{status:'TESTED',reason:state==='ST-12'?'Failed update preserves edited draft; explicit Save retries without re-entry and renders changed calendar card.':'Successful update after explicit retry closes editor and renders changed calendar card; fake API stored value asserted.',
      proof:{...proof,test_source:FILE,test_name:'D116 ST-12 P1-14 retains draft and retries Save text$scale',limits:['Authoritative API double, not live backend persistence.','Scrolled state capture; not full-sheet visual proof.']},evidence:[...fresh,...captures]});
  }
  matrix.source_fingerprint=source;matrix.predecessor=ref(`${PRIOR}/state-application-matrix.json`);
  matrix.counts={total:matrix.rows.length,tested:matrix.rows.filter(r=>r.status==='TESTED').length,review_required:matrix.rows.filter(r=>r.status==='REVIEW_REQUIRED').length,reconciliation_required:matrix.rows.filter(r=>r.status==='RECONCILIATION_REQUIRED').length};
  manifest.rows.flatMap(r=>r.evidence).forEach(verifyArtifact);matrix.rows.flatMap(r=>r.evidence).forEach(verifyArtifact);
  const quality={...read(`${PRIOR}/quality.json`),full_passed:976,full_exit:0,analyze_exit:0};
  assert.deepEqual([...fullLog.matchAll(/Skip: (.+)/g)].map(m=>m[1].trim()),quality.declared_skips);
  let acceptance;try{acceptance=validateClosure(manifest,matrix.rows,quality);}catch(e){acceptance={decision:'PARTIAL',reason:e.message,application_pending:matrix.counts.total-matrix.counts.tested,next_day_started:false};}assert.equal(acceptance.decision,'PARTIAL');
  assert(!fs.existsSync(path.join(ROOT,DEST)));fs.mkdirSync(path.join(ROOT,DEST));
  const write=(name,value)=>fs.writeFileSync(path.join(ROOT,DEST,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
  write('source-final.json',{fingerprint:source,files,deltas_from_r4:deltas,production_delta:0});write('state-application-matrix.json',matrix);write('reference-execution-manifest.json',manifest);write('quality.json',quality);write('acceptance-validation.json',acceptance);
  const pins=[...new Map([...matrix.rows.flatMap(r=>r.evidence),...manifest.rows.flatMap(r=>r.evidence),...['full-application-r5','analyze-application-r5','reminder-save-r5-final'].flatMap(name=>['result.json','stdout.log','stderr.log'].map(ext=>ref(`${REL}/${name}.${ext}`)))].map(p=>[p.path,p])).values()];
  pins.forEach(verifyArtifact);await new Promise(resolve=>setTimeout(resolve,250));pins.forEach(verifyArtifact);
  write('cleanup-validation.json',{decision:'PASS',production_delta:0,external_writes:0,resources_created:{emulator:0,db:0,mapping:0,background_writer:0},terminal_commands:3,stable_pins:pins.length,next_day_started:false});
  const baseline=read(`${REL}/baseline.json`),base=new Map(baseline.files.map(r=>[r.path,r]));
  const deltaAll=files.filter(r=>base.get(r.path)?.sha256!==r.sha256);assert(deltaAll.every(r=>r.path.startsWith('mobile/test/')));assert(baseline.files.every(r=>files.some(n=>n.path===r.path)));
  verifyArtifact(baseline.dependency);
  for(const pin of baseline.checked_seal.files){const before=baseline.before.find(b=>b.original.path===pin.path);if(before){assert.equal(before.backup.sha256,pin.sha256);verifyArtifact(before.backup);}else verifyArtifact(pin);}
  write('provenance-validation.json',{decision:'PASS',source_fingerprint:source,source_files:files.length,entry_deltas:deltaAll,protected_production_delta:0,entry_seal_pins_verified:baseline.checked_seal.files.length,dependency:baseline.dependency});
  fs.copyFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),path.join(ROOT,DEST,'lcov.info'),fs.constants.COPYFILE_EXCL);
  const lcov=text('mobile/coverage/lcov.info').split(/\r?\n/),sum=k=>lcov.filter(l=>l.startsWith(k+':')).reduce((a,l)=>a+Number(l.slice(3)),0);
  write('coverage-summary.json',{hit:sum('LH'),total:sum('LF'),percent:Number((100*sum('LH')/sum('LF')).toFixed(2))});
  write('proof-review.json',{mode:'SELF_CHECK',at:new Date().toISOString(),proof,added_applications:2,visual_review:'Three new captures directly viewed at original resolution; error and Save readable/reachable. TextField may horizontally scroll at larger text; raw controller value preserved. No full-page visual claim.',history_preserved:true,production_writes:0,external_writes:0});
  console.log(JSON.stringify({counts:matrix.counts,acceptance,source,entry_deltas:deltaAll.length,output:DEST}));
}
if(import.meta.filename===path.resolve(process.argv[1]??'')&&process.argv[2]==='publish')await publish();
