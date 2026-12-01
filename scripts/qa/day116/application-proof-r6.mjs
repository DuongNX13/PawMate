import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, read, ref, inventory} from '../day113/reconcile.mjs';
import {REL, fingerprint} from './evidence.mjs';
import {caseBody} from './application-proof-r4.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {validateClosure} from './validate.mjs';

export const SPECS = [
  {family:'P1-03', file:'mobile/test/features/auth/register_screen_test.dart',
    name:'Register network error stays inline and allows retry', backup:'register_screen_test.dart',
    capture:'D116-ST02-P103-error', anchors:[
      "code: 'NET_001'", 'textScale: 2', 'const Size(320, 568)',
      'expect(fakeApi.registerCalls, 1)', 'fakeApi.error = null',
      'expect(submit.hitTestable(), findsOneWidget)', 'await tester.tap(submit)',
      'expect(fakeApi.registerCalls, 2)', "expect(fakeApi.lastEmail, 'nam@example.com')",
      "expect(fakeApi.lastPhone, '0901234567')", "'register-password-field'",
      "expect(find.text('OTP target: nam@example.com'), findsOneWidget)",
      "expect(find.text('Registration: user-1'), findsOneWidget)",
      'expect(errorMessage, findsNothing)', 'expectNoFlutterOverflow(tester)'],
    outcome:'Retained credentials and phone; actual second submit routes to OTP with registration ID.'},
  {family:'P1-04', file:'mobile/test/features/auth/otp_screen_test.dart',
    name:'Resend failure stays on OTP and exposes recovery message', backup:'otp_screen_test.dart',
    capture:'D116-ST02-P104-error', anchors:[
      "code: 'NET_001'", 'textScale: 2', 'const Size(320, 568)',
      'expect(fakeApi.resendCalls, 1)', 'fakeApi.resendError = null',
      'expect(resend.hitTestable(), findsOneWidget)', 'await tester.tap(resend)',
      'expect(fakeApi.resendCalls, 2)', "expect(find.text('Đã gửi lại email xác minh'), findsOneWidget)",
      "expect(find.text('Gửi lại mã (60s)'), findsOneWidget)",
      "expect(find.text('Không thể kết nối tới máy chủ PawMate.'), findsNothing)",
      "expect(find.text('Xác minh mã OTP'), findsOneWidget)", 'expectNoFlutterOverflow(tester)'],
    outcome:'Actual resend retry returns success and cooldown; inline error removed after its animation; remains on OTP.'},
];
const text = p => fs.readFileSync(path.resolve(ROOT,p),'utf8');
export function checkRecovery(sources, raw, code) {
  assert.equal(code,0);
  const events=raw.split(/\r?\n/).filter(l=>l.trim().startsWith('{')).map(l=>JSON.parse(l));
  assert.equal(events.filter(e=>e.type==='done').length,1);
  assert.equal(events.find(e=>e.type==='done').success,true);
  assert(!events.some(e=>e.type==='error'));
  const suites=new Map(events.filter(e=>e.type==='suite').map(e=>[e.suite.id,e.suite.path]));
  const starts=events.filter(e=>e.type==='testStart'&&!e.test.name.startsWith('loading '));
  assert.equal(starts.length,21);
  assert.equal(new Set(starts.map(e=>e.test.id)).size,21);
  const done=events.filter(e=>e.type==='testDone');
  for(const e of starts){
    const matches=done.filter(d=>d.testID===e.test.id); assert.equal(matches.length,1);
    assert.equal(matches[0].result,'success'); assert.equal(matches[0].skipped,false);
    assert.equal(matches[0].hidden,false);
    const file=suites.get(e.test.suiteID)?.replace('D:/mp/PawMate/mobile/','mobile/');
    assert(SPECS.some(s=>s.file===file),'Unexpected suite');
  }
  for(const spec of SPECS){
    const body=caseBody(sources[spec.file],spec.name);
    for(const a of spec.anchors)assert(body.includes(a),a);
    const match=starts.filter(e=>e.test.name===spec.name);assert.equal(match.length,1);
    assert.equal(suites.get(match[0].test.suiteID)?.replace('D:/mp/PawMate/mobile/','mobile/'),spec.file);
    const retry=body.indexOf(spec.family==='P1-03'?'fakeApi.error = null':'fakeApi.resendError = null');
    assert(retry>0); assert(!body.slice(retry).includes('enterText'),'Must retry without re-entry');
  }
  return {executed:21,applications:2,viewport:'320x568',text_scale:2,proof_kind:'WIDGET_WITH_DECLARED_DOUBLES'};
}

export async function publish(){
  const priorPath=`${REL}/application-review-r4`,dest=`${REL}/application-review-r6`;
  assert(!fs.existsSync(path.join(ROOT,dest)),'Fresh publication only');
  const prior=read(`${priorPath}/source-final.json`),files=inventory(),old=new Map(prior.files.map(r=>[r.path,r]));
  assert.equal(files.length,prior.files.length);
  const delta=files.filter(r=>old.get(r.path)?.sha256!==r.sha256);
  assert.deepEqual(delta.map(r=>r.path).sort(),SPECS.map(s=>s.file).sort());
  const names=['auth-retry-r6-target-fixed','full-application-r6-target-fixed','analyze-application-r6-final'];
  const [run,full,analyze]=names.map(n=>read(`${REL}/${n}.result.json`));
  for(const r of [run,full,analyze])assert.equal(r.exit_code,0);
  const sources=Object.fromEntries(SPECS.map(s=>[s.file,text(s.file)]));
  const proof=checkRecovery(sources,text(run.stdout),run.exit_code);
  const log=text(full.stdout);assert(log.includes('+974 ~1: All tests passed!'));
  const source=fingerprint(files),matrix=structuredClone(read(`${priorPath}/state-application-matrix.json`));
  const manifest=structuredClone(read(`${priorPath}/reference-execution-manifest.json`));
  const backups=new Map(SPECS.map(s=>{
    const backup=ref(`${REL}/before-auth-retry-r6/${s.backup}`);
    assert.equal(backup.sha256,old.get(s.file).sha256);return [s.file,backup];
  }));
  const runPins=names.flatMap(n=>['result.json','stdout.log','stderr.log'].map(ext=>ref(`${REL}/${n}.${ext}`)));
  const refresh=pins=>pins.flatMap(pin=>{
    if(!backups.has(pin.path))return [pin];
    const backup=backups.get(pin.path);assert.equal(pin.sha256,backup.sha256);
    return [backup,ref(pin.path),...runPins];
  });
  for(const r of matrix.rows)r.evidence=refresh(r.evidence);
  for(const r of manifest.rows){
    r.evidence=refresh(r.evidence);r.source_fingerprint=source;
    if(backups.has(r.test_source)) {
      assert.equal(caseBody(sources[r.test_source],r.test_name),caseBody(text(backups.get(r.test_source).path),r.test_name),'Changed reference body');
    }
  }
  manifest.source_fingerprint=source;
  const captures=[];
  for(const spec of SPECS){
    const row=matrix.rows.find(r=>r.state_id==='ST-02'&&r.family_id===spec.family);assert.equal(row.status,'REVIEW_REQUIRED');
    const media=['png','json','semantics.txt'].map(ext=>ref(`${REL}/auth-retry-r6-accepted-captures/${spec.capture}.${ext}`));
    captures.push(...media);
    Object.assign(row,{status:'TESTED',reason:spec.outcome,proof:{test_source:spec.file,test_name:spec.name,...proof,
      limits:['Declared API double; no live authentication or email delivery claim.','New owner checkpoint at text2 only; not a full-page or all-scale visual proof.','Register destination is a diagnostic route fixture, not production OTP layout.']},evidence:[ref(spec.file),...runPins,...media]});
  }
  matrix.source_fingerprint=source;matrix.predecessor=ref(`${priorPath}/state-application-matrix.json`);
  matrix.counts={total:matrix.rows.length,tested:matrix.rows.filter(r=>r.status==='TESTED').length,review_required:matrix.rows.filter(r=>r.status==='REVIEW_REQUIRED').length,reconciliation_required:matrix.rows.filter(r=>r.status==='RECONCILIATION_REQUIRED').length};
  assert.deepEqual(matrix.counts,{total:150,tested:78,review_required:66,reconciliation_required:6});
  const quality={...read(`${priorPath}/quality.json`),full_exit:0,analyze_exit:0,full_passed:974,unresolved_harness_branches:2};
  assert.deepEqual([...log.matchAll(/Skip: (.+)/g)].map(m=>m[1].trim()),quality.declared_skips);
  let acceptance;try{acceptance=validateClosure(manifest,matrix.rows,quality);}catch(e){acceptance={decision:'PARTIAL',reason:e.message,application_pending:72,next_day_started:false};}assert.equal(acceptance.decision,'PARTIAL');
  const pins=[...new Map([...matrix.rows.flatMap(r=>r.evidence),...manifest.rows.flatMap(r=>r.evidence),...runPins].map(p=>[p.path,p])).values()];
  pins.forEach(verifyArtifact); await new Promise(resolve=>setTimeout(resolve,250));pins.forEach(verifyArtifact);
  const baseline=read(`${REL}/baseline.json`),base=new Map(baseline.files.map(r=>[r.path,r]));
  const allDeltas=files.filter(r=>base.get(r.path)?.sha256!==r.sha256);assert(allDeltas.every(r=>r.path.startsWith('mobile/test/')));
  assert(baseline.files.every(r=>files.some(n=>n.path===r.path)));verifyArtifact(baseline.dependency);
  for(const pin of baseline.checked_seal.files){const before=baseline.before.find(b=>b.original.path===pin.path);if(before){assert.equal(before.backup.sha256,pin.sha256);verifyArtifact(before.backup);}else verifyArtifact(pin);}
  fs.mkdirSync(path.join(ROOT,dest));
  const write=(name,value)=>fs.writeFileSync(path.join(ROOT,dest,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
  write('source-final.json',{fingerprint:source,files,deltas_from_r4:delta,production_delta:0});
  write('state-application-matrix.json',matrix);write('reference-execution-manifest.json',manifest);write('quality.json',quality);write('acceptance-validation.json',acceptance);
  write('provenance-validation.json',{decision:'PASS',source_fingerprint:source,source_files:files.length,entry_deltas:allDeltas,protected_production_delta:0,entry_seal_pins_verified:baseline.checked_seal.files.length,dependency:baseline.dependency});
  write('cleanup-validation.json',{decision:'PASS',scope:'Local widget/Node processes only; no device/cloud resources created.',terminal_commands:names.length,stable_pins:pins.length,external_writes:0,next_day_started:false});
  fs.copyFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),path.join(ROOT,dest,'lcov.info'),fs.constants.COPYFILE_EXCL);
  const lcov=text('mobile/coverage/lcov.info').split(/\r?\n/),sum=k=>lcov.filter(l=>l.startsWith(k+':')).reduce((n,l)=>n+Number(l.slice(3)),0);
  write('coverage-summary.json',{hit:sum('LH'),total:sum('LF'),percent:Number((100*sum('LH')/sum('LF')).toFixed(2))});
  write('proof-review.json',{mode:'SELF_CHECK',at:new Date().toISOString(),proof,captures,visual_review:'Two error checkpoints directly viewed at original resolution. Scrolled checkpoints; no whole-screen claim.',stopped_branch:'R5 reminder Save recipe recurred after correction; archived and withdrawn, no R5 application credited.',history_preserved:true,production_writes:0});
  console.log(JSON.stringify({counts:matrix.counts,acceptance,source,entry_deltas:allDeltas.length,output:dest}));
}
if(import.meta.filename===path.resolve(process.argv[1]??'')&&process.argv[2]==='publish')await publish();
