import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, read, ref, inventory} from '../day113/reconcile.mjs';
import {REL, fingerprint} from './evidence.mjs';
import {ROUTES, AUTH_TEST} from './application-proof.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {validateClosure} from './validate.mjs';

export const ALL_ROUTES={...ROUTES,'P2-05':'/rescue/map','P2-13':'/health/knowledge','P2-14':'/profile/notifications'};
const suite='guest is blocked from every protected route family';
export function checkAuth(source, stdout, code) {
  assert.equal(code,0);
  const start=source.indexOf(`testWidgets('${suite}'`);
  assert(start>=0);
  const body=source.slice(start,source.indexOf('testWidgets(',start+12));
  const list=body.match(/const protectedLocations = <String>\[([\s\S]*?)\];/);
  assert(list);
  const actual=new Set([...list[1].matchAll(/'([^']+)'/g)].map(m=>m[1]));
  Object.values(ALL_ROUTES).forEach(route=>assert(actual.has(route),route));
  for(const anchor of ["reason: '$location must require a valid secure session.'",
    ".queryParameters['returnTo']", "reason: '$location must survive the Login redirect unchanged.'",
    'harness.router.go(location)', 'await tester.pumpAndSettle()']) assert(body.includes(anchor),anchor);
  assert(stdout.includes(`loading D:/mp/PawMate/mobile/${AUTH_TEST.replace('mobile/','')}`),'Wrong loaded test file');
  assert(stdout.split(/\r?\n/).some(line=>/^\d\d:\d\d \+\d+: /.test(line)&&line.endsWith(`: ${suite}`)),'Route sweep not executed');
  assert(/\+\d+: All tests passed!/.test(stdout),'Missing terminal test outcome');
  return {families:28,distinct_locations:actual.size};
}
export const EXTRA=[
  {state_id:'ST-11',family_id:'P1-06',file:'mobile/test/features/pets/pet_screens_day18_test.dart',
    name:'P1-06 edit mode pre-fills and updates the selected pet',anchors:[
      "await tester.enterText(_textField('pet-form-name-field'), 'Mochi mới')",
      "await tester.tap(find.byKey(const Key('pet-form-save-button')))",
      "expect(api.lastUpdate?.name, 'Mochi mới')", "expect(find.text('Pet detail target: pet-1'), findsOneWidget)"]},
  {state_id:'ST-11',family_id:'P2-15',file:'mobile/test/features/preferences/day61_profile_privacy_screen_test.dart',
    name:'P2-15 loads, edits and saves authoritative privacy defaults',anchors:[
      "await tester.tap(find.text('Lưu thay đổi'))", 'expect(source.privacy.hideHouseNumber, isFalse)',
      "expect(find.text('Đã lưu cài đặt quyền riêng tư.'), findsOneWidget)"]},
  {state_id:'ST-02',family_id:'P1-10',file:'mobile/test/features/day115_detail_recovery_test.dart',
    name:'D115 Vet transient error remains retryable and redacts internals',anchors:[
      "expect(find.textContaining('PRIVATE_DIAGNOSTIC'), findsNothing)",
      "await tester.tap(find.text('Thử lại'))", 'expect(requests, 2)',
      "await tester.tap(find.text('Về danh sách phòng khám'))",
      "expect(router.routeInformationProvider.value.uri.path, '/vets/list')"],
    reason:'Actual Retry makes a second request without exposing internal diagnostic; safe-list recovery is tapped and asserted.'},
  {state_id:'ST-02',family_id:'P2-11',file:'mobile/test/features/adoption/day55_adoption_request_chat_widget_states_test.dart',
    name:'request form error state retries into the form',anchors:[
      "code: 'NETWORK_OFFLINE'", "expect(find.byKey(const Key('adoption-request-error')), findsOneWidget)",
      'source.detailError = null', "await tester.tap(find.text('Thử lại'))",
      "expect(find.byKey(const Key('adoption-request-form')), findsOneWidget)"],
    reason:'Initial request-form network error is observed; actual Retry restores the real form at320/text2.'},
  {state_id:'ST-02',family_id:'P2-12',file:'mobile/test/features/adoption/day55_adoption_request_chat_widget_states_test.dart',
    name:'chat error and closed states remain recoverable',anchors:[
      "readError: const AdoptionApiException('offline', code: 'NETWORK_OFFLINE')",
      "expect(find.byKey(const Key('adoption-chat-error')), findsOneWidget)",
      'source.readError = null', "await tester.tap(find.text('Thử lại'))",
      "expect(find.byKey(const Key('adoption-chat-composer')), findsOneWidget)"],
    reason:'Initial chat network error is observed; actual Retry restores composer at320/text2; subsequent closed state remains explicit.'},
];
export function checkExtra(proof, source, stdout) {
  const match=[...source.matchAll(/testWidgets\(\s*'([^']+)'/g)].find(m=>m[1]===proof.name);
  assert(match,proof.name); const start=match.index;
  const next=source.indexOf('testWidgets(',start+12),body=source.slice(start,next<0?undefined:next);
  proof.anchors.forEach(a=>assert(body.includes(a),a));
  assert(stdout.includes(`${proof.file.replace('mobile/','')}: ${proof.name}`),'Unexecuted owner assertion');
}
const text=p=>fs.readFileSync(path.resolve(ROOT,p),'utf8').replace(/^\uFEFF/,'');
export function publish() {
  const previous=read(`${REL}/source-final.json`),files=inventory();
  const old=new Map(previous.files.map(r=>[r.path,r]));
  assert.equal(files.length,previous.files.length);
  const diff=files.filter(r=>old.get(r.path)?.sha256!==r.sha256);
  assert.deepEqual(diff.map(r=>r.path),[AUTH_TEST],'Only the expanded auth test may differ');
  const auth=read(`${REL}/auth-owner-expansion.result.json`);
  assert(auth.command.includes(AUTH_TEST.replace('mobile/','')),'Wrong test selection');
  const authProof=checkAuth(text(AUTH_TEST),text(auth.stdout),auth.exit_code);
  const full=read(`${REL}/full-application-r3.result.json`),analyze=read(`${REL}/analyze-application-r3.result.json`);
  assert.equal(full.exit_code,0);assert.equal(analyze.exit_code,0);
  EXTRA.forEach(p=>checkExtra(p,text(p.file),text(full.stdout)));
  const original=read(`${REL}/application-review-r2/state-application-matrix.json`);
  const rows=structuredClone(original.rows),manifest=structuredClone(read(`${REL}/reference-execution-manifest.json`));
  const current=fingerprint(files);
  manifest.source_fingerprint=current;
  for(const row of manifest.rows) {
    row.source_fingerprint=current;
    if(row.id==='UX-26') {
      row.evidence=row.evidence.filter(e=>e.path!==AUTH_TEST).concat(ref(AUTH_TEST),ref(`${REL}/auth-owner-expansion.result.json`),ref(auth.stdout));
      row.equivalence={unchanged_production:true,capture_reuse:'Original UX26 Login capture; production, fonts, helper unchanged. New route assertions executed separately.'};
    }
  }
  for(const [family,route] of Object.entries(ALL_ROUTES)) {
    const row=rows.find(r=>r.state_id==='UX-26'&&r.family_id===family);assert(row);
    Object.assign(row,{status:'TESTED',reason:'Production router redirects each declared route to Login and preserves its exact returnTo; 28 families checked explicitly.',
      proof:{route,test_source:AUTH_TEST,test_name:suite,auth_result:authProof,limits:family==='P1-11'?['Review is guarded through owning detail route.']:[]},
      evidence:[ref(AUTH_TEST),ref('mobile/lib/app/router/app_router.dart'),ref(`${REL}/auth-owner-expansion.result.json`),ref(auth.stdout),
        ...manifest.rows.find(r=>r.id==='UX-26').evidence]});
  }
  for(const proof of EXTRA) {
    const row=rows.find(r=>r.state_id===proof.state_id&&r.family_id===proof.family_id);assert(row&&row.status==='REVIEW_REQUIRED');
    Object.assign(row,{status:'TESTED',reason:proof.reason??'Actual Save action, changed value at service boundary, and success/destination asserted on real owner widget.',
      proof:{test_source:proof.file,test_name:proof.name,limits:['Declared API/store doubles, not live persistence.']},
      evidence:[ref(proof.file),ref(`${REL}/full-application-r3.result.json`),ref(full.stdout),...manifest.rows.find(r=>r.id===proof.state_id).evidence]});
  }
  const counts={total:rows.length,tested:rows.filter(r=>r.status==='TESTED').length,
    review_required:rows.filter(r=>r.status==='REVIEW_REQUIRED').length,reconciliation_required:rows.filter(r=>r.status==='RECONCILIATION_REQUIRED').length};
  rows.flatMap(r=>r.evidence).forEach(verifyArtifact);
  const quality={...read(`${REL}/quality.json`),full_exit:full.exit_code,analyze_exit:analyze.exit_code,
    full_passed:Number(text(full.stdout).match(/\+(\d+)(?: ~\d+)?: All tests passed!/)[1]),
    declared_skips:[...text(full.stdout).matchAll(/Skip: (.+)/g)].map(m=>m[1].trim())};
  assert.deepEqual(quality.declared_skips,['Requires the local PawMate backend and seeded mobile E2E account.']);
  let decision;
  try {decision=validateClosure(manifest,rows,quality);} catch(e){decision={decision:'PARTIAL',reason:e.message,application_pending:counts.total-counts.tested,next_day_started:false};}
  assert.equal(decision.decision,'PARTIAL');
  const dest=`${REL}/application-review-r3`;assert(!fs.existsSync(path.join(ROOT,dest)),'Fresh checkpoint required');
  fs.mkdirSync(path.join(ROOT,dest));
  const write=(n,v)=>fs.writeFileSync(path.join(ROOT,dest,n),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
  write('source-final.json',{fingerprint:current,files,deltas_from_r1:diff,production_delta:0});
  write('state-application-matrix.json',{day:116,source_fingerprint:current,predecessor:ref(`${REL}/application-review-r2/state-application-matrix.json`),rows,counts});
  write('reference-execution-manifest.json',manifest);write('quality.json',quality);write('acceptance-validation.json',decision);
  const lcov=text('mobile/coverage/lcov.info').split(/\r?\n/),sum=k=>lcov.filter(l=>l.startsWith(k+':')).reduce((a,l)=>a+Number(l.slice(3)),0);
  fs.copyFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),path.join(ROOT,dest,'lcov.info'),fs.constants.COPYFILE_EXCL);
  write('coverage-summary.json',{hit:sum('LH'),total:sum('LF'),percent:Number((100*sum('LH')/sum('LF')).toFixed(2))});
  write('proof-review.json',{mode:'SELF_CHECK',date:new Date().toISOString(),auth:authProof,new_test_assertions:3,
    auth_return_to_checked_each_location:true,added_applications_vs_r2:3+EXTRA.length,additional_existing_proofs:EXTRA,
    historical_outputs_preserved:true,production_writes:0,external_writes:0,
    limits:['SRS conflicts and ST22 CTA branch remain unresolved.','No new native/network/persistence/TalkBack proof.']});
  console.log(JSON.stringify({counts,source:current,quality,decision,output:dest}));
}
if(import.meta.filename===path.resolve(process.argv[1]??'') && process.argv[2]==='publish')publish();
