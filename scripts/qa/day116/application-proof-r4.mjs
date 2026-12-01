import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {REL,fingerprint} from './evidence.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {validateClosure} from './validate.mjs';
import {checkExtra} from './application-proof-r3.mjs';

export const CHANGED=[
  'mobile/test/features/notifications/notification_center_screen_test.dart',
  'mobile/test/features/preferences/day61_profile_privacy_screen_test.dart',
  'mobile/test/features/reminders/reminder_calendar_screen_test.dart',
];
export const PRIVACY={state_id:'ST-12',family_id:'P2-15',file:CHANGED[1],
  name:'P2-15 save failure retains the local toggle draft',anchors:[
    'expect(tile.value, isFalse)', "find.textContaining('Thay đổi trên màn hình vẫn được giữ')",
    'source.failPrivacySave = false', "await tester.tap(find.text('Lưu thay đổi'))",
    'expect(source.privacy.reviewMediaBeforePublish, isFalse)',
    "expect(find.text('Đã lưu cài đặt quyền riêng tư.'), findsOneWidget)"]};
const text=p=>fs.readFileSync(path.resolve(ROOT,p),'utf8').replace(/^\uFEFF/,'');
export function executedEvents(raw,exit) {
  assert.equal(exit,0);
  const events=raw.trim().split(/\r?\n/).map(l=>JSON.parse(l));
  assert.equal(events.at(-1).type,'done');assert.equal(events.at(-1).success,true);
  assert(!events.some(e=>e.type==='error'));
  const suites=new Map(events.filter(e=>e.type==='suite').map(e=>[e.suite.id,e.suite.path]));
  const finished=new Map();
  for(const e of events.filter(e=>e.type==='testDone')){assert(!finished.has(e.testID));finished.set(e.testID,e);}
  const starts=events.filter(e=>e.type==='testStart'&&!e.test.name.startsWith('loading '));
  assert.equal(starts.length,35,'Unexpected executed case inventory');
  assert.equal(new Set(starts.map(e=>e.test.id)).size,35);
  return starts.map(e=>{
    const test=e.test,done=finished.get(test.id);assert(done,'Missing individual completion');
    assert.equal(done.result,'success');assert.equal(done.skipped,false);assert.equal(done.hidden,false);
    const file=suites.get(test.suiteID);assert(file);
    const relative=file.replace('D:/mp/PawMate/mobile/','');
    assert(CHANGED.map(f=>f.replace('mobile/','')).includes(relative),'Unexpected suite identity');
    return `${relative}: ${test.name}`;
  }).join('\n');
}
export function caseBody(source,name) {
  const match=[...source.matchAll(/testWidgets\(\s*'([^']+)'/g)].find(m=>m[1]===name);
  assert(match,`Missing exact case ${name}`);
  const end=source.indexOf('\n  });',match.index);assert(end>match.index);
  return source.slice(match.index,end+7);
}
export function checkRetry(family,source,stdout,exit) {
  assert.equal(exit,0);assert(['P1-14','P1-15'].includes(family));
  const name=`D116 ST-02 ${family} actual retry text$scale`;
  const start=source.indexOf(`testWidgets('${name}'`);assert(start>=0);
  const end=source.indexOf('\n    });',start);assert(end>start);
  const body=source.slice(start,end);
  for(const anchor of ['final scale in [1.0, 1.3, 2.0]'])assert(source.includes(anchor));
  for(const anchor of ['..failList = true','const Size(320, 568)',
    'expect(api.listCalls, 1)', 'api.failList = false','await tester.tap(retry)',
    'expect(api.listCalls, 2)', 'expectNoFlutterOverflow(tester)',
    "find.widgetWithText(OutlinedButton, 'Thử lại')",'expect(retry.hitTestable(), findsOneWidget)'])assert(body.includes(anchor),anchor);
  const empty=family==='P1-14'?'Chưa có lịch nhắc':'Chưa có thông báo mới';
  assert(body.includes(`expect(find.text('${empty}'), findsOneWidget)`));
  const file=family==='P1-14'?CHANGED[2]:CHANGED[0];
  for(const scale of ['1.0','1.3','2.0'])assert(stdout.includes(`${file.replace('mobile/','')}: D116 ST-02 ${family} actual retry text${scale}`),'Missing executed scale');
  return {family_id:family,scales:[1,1.3,2],viewport:'320x568',attempts:2};
}
export function publish() {
  const previous=`${REL}/application-review-r3`,prior=read(`${previous}/source-final.json`),files=inventory();
  assert.equal(files.length,prior.files.length);
  const old=new Map(prior.files.map(r=>[r.path,r]));
  const delta=files.filter(r=>old.get(r.path)?.sha256!==r.sha256);
  assert.deepEqual(delta.map(r=>r.path).sort(),[...CHANGED].sort());
  const full=read(`${REL}/full-application-r4.result.json`),analyze=read(`${REL}/analyze-application-r4.result.json`),focused=read(`${REL}/owner-recovery-r4-events.result.json`);
  for(const result of [full,analyze,focused])assert.equal(result.exit_code,0);
  const log=text(full.stdout),focusedLog=executedEvents(text(focused.stdout),focused.exit_code);
  assert(log.includes('+974 ~1: All tests passed!'));
  const proofs=['P1-14','P1-15'].map(family=>checkRetry(family,text(family==='P1-14'?CHANGED[2]:CHANGED[0]),focusedLog,focused.exit_code));
  checkExtra(PRIVACY,text(PRIVACY.file),focusedLog);
  const captures=`${REL}/recovery-r4-events-captures`;
  const captureRefs=['P114','P115'].flatMap(owner=>['1-0','1-3','2-0'].flatMap(scale=>
    ['png','json','semantics.txt'].map(ext=>ref(`${captures}/D116-ST02-${owner}-text${scale}.${ext}`))));
  const manifest=structuredClone(read(`${previous}/reference-execution-manifest.json`));
  const matrix=structuredClone(read(`${previous}/state-application-matrix.json`));
  const source=fingerprint(files);manifest.source_fingerprint=source;
  const refresh=list=>list.flatMap(pin=>{
    if(!CHANGED.includes(pin.path))return [pin];
    const backup=ref(`${REL}/before-recovery-r4/${pin.path}`);
    assert.equal(backup.sha256,pin.sha256,'Historical test preimage drift');
    return [backup,ref(pin.path),ref(`${REL}/full-application-r4.result.json`),ref(full.stdout)];
  });
  // Prove reused contextual test bodies are unchanged, not just file similarity.
  for(const name of ['P1-15 empty state follows ST-24 recovery actions','P2-15 loads, edits and saves authoritative privacy defaults']) {
    const file=name.startsWith('P1-15')?CHANGED[0]:CHANGED[1];
    assert.equal(caseBody(text(file),name),caseBody(text(`${REL}/before-recovery-r4/${file}`),name));
    assert(focusedLog.includes(`${file.replace('mobile/','')}: ${name}`));
  }
  for(const row of manifest.rows){row.source_fingerprint=source;row.evidence=refresh(row.evidence);}
  for(const row of matrix.rows)row.evidence=refresh(row.evidence);
  for(const proof of proofs){
    const row=matrix.rows.find(r=>r.state_id==='ST-02'&&r.family_id===proof.family_id);assert.equal(row.status,'REVIEW_REQUIRED');
    const file=proof.family_id==='P1-14'?CHANGED[2]:CHANGED[0];
    Object.assign(row,{status:'TESTED',reason:'Explicit Retry clears owning API error and restores empty collection; two requests asserted at three text scales.',proof:{...proof,test_source:file,limits:['API double; simulated viewport; no live network/device claim.']},
      evidence:[ref(file),ref(`${REL}/owner-recovery-r4-events.result.json`),ref(focused.stdout),...captureRefs.filter(r=>r.path.includes(proof.family_id==='P1-14'?'P114':'P115'))]});
  }
  const privacyRow=matrix.rows.find(r=>r.state_id===PRIVACY.state_id&&r.family_id===PRIVACY.family_id);assert.equal(privacyRow.status,'REVIEW_REQUIRED');
  Object.assign(privacyRow,{status:'TESTED',reason:'Failed Save retains edited toggle; explicit Save retry without re-entry persists retained value and shows success.',proof:{test_source:PRIVACY.file,test_name:PRIVACY.name,limits:['Fake authoritative preference store, not remote persistence.']},evidence:[ref(PRIVACY.file),ref(`${REL}/owner-recovery-r4-events.result.json`),ref(focused.stdout),ref(`${REL}/full-application-r4.result.json`),ref(full.stdout)]});
  matrix.source_fingerprint=source;matrix.predecessor=ref(`${previous}/state-application-matrix.json`);
  matrix.counts={total:matrix.rows.length,tested:matrix.rows.filter(r=>r.status==='TESTED').length,review_required:matrix.rows.filter(r=>r.status==='REVIEW_REQUIRED').length,reconciliation_required:matrix.rows.filter(r=>r.status==='RECONCILIATION_REQUIRED').length};
  matrix.rows.flatMap(r=>r.evidence).forEach(verifyArtifact);manifest.rows.flatMap(r=>r.evidence).forEach(verifyArtifact);
  const quality={...read(`${previous}/quality.json`),full_passed:974,full_exit:0,analyze_exit:0};
  const skips=[...log.matchAll(/Skip: (.+)/g)].map(m=>m[1].trim());assert.deepEqual(skips,quality.declared_skips);
  let acceptance;try{acceptance=validateClosure(manifest,matrix.rows,quality);}catch(e){acceptance={decision:'PARTIAL',reason:e.message,application_pending:matrix.counts.total-matrix.counts.tested,next_day_started:false};}
  assert.equal(acceptance.decision,'PARTIAL');
  const dest=`${REL}/application-review-r4`;assert(!fs.existsSync(path.join(ROOT,dest)));fs.mkdirSync(path.join(ROOT,dest));
  const write=(name,value)=>fs.writeFileSync(path.join(ROOT,dest,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
  write('source-final.json',{fingerprint:source,files,deltas_from_r3:delta,production_delta:0});
  write('state-application-matrix.json',matrix);write('reference-execution-manifest.json',manifest);write('quality.json',quality);write('acceptance-validation.json',acceptance);
  fs.copyFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),path.join(ROOT,dest,'lcov.info'),fs.constants.COPYFILE_EXCL);
  const lcov=text('mobile/coverage/lcov.info').split(/\r?\n/),sum=k=>lcov.filter(l=>l.startsWith(k+':')).reduce((a,l)=>a+Number(l.slice(3)),0);
  write('coverage-summary.json',{hit:sum('LH'),total:sum('LF'),percent:Number((100*sum('LH')/sum('LF')).toFixed(2))});
  write('proof-review.json',{mode:'SELF_CHECK',at:new Date().toISOString(),added_applications:3,focused_pass:35,proofs,privacy:PRIVACY,captures: captureRefs,visual_review:'Six new captures directly viewed at original resolution; scrolled checkpoints do not prove full-page title visibility. Frozen navigation unchanged.',history_preserved:true,production_writes:0,external_writes:0});
  console.log(JSON.stringify({counts:matrix.counts,acceptance,source,output:dest}));
}
if(import.meta.filename===path.resolve(process.argv[1]??'')&&process.argv[2]==='publish')publish();
