import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, read, ref, inventory} from '../day113/reconcile.mjs';
import {REL, fingerprint} from './evidence.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {validateClosure} from './validate.mjs';

export const AUTH_TEST = 'mobile/test/app/router/auth_route_guard_test.dart';
export const ADOPTION_TEST = 'mobile/test/features/adoption/day54_adoption_ui_test.dart';
export const ROUTES = {
  'P1-05':'/pets/list', 'P1-06':'/pets/create', 'P1-07':'/pets',
  'P1-08':'/vets/map', 'P1-09':'/vets/list', 'P1-10':'/vets/vet-1',
  'P1-11':'/vets/vet-1', 'P1-12':'/health', 'P1-13':'/health/events/new',
  'P1-14':'/health/reminders', 'P1-15':'/notifications', 'P1-16':'/profile',
  'P2-01':'/rescue', 'P2-02':'/rescue/create', 'P2-03':'/rescue/create/details',
  'P2-04':'/rescue/case-1', 'P2-06':'/rescue/case-1/comment',
  'P2-07':'/rescue/case-1/status', 'P2-08':'/rescue/case-1/discussion',
  'P2-09':'/adoption', 'P2-10':'/adoption/11111111-1111-4111-8111-111111111111',
  'P2-11':'/adoption/11111111-1111-4111-8111-111111111111/request',
  'P2-12':'/adoption/chat/33333333-3333-4333-8333-333333333333',
  'P2-15':'/profile/privacy', 'P2-16':'/profile/controls',
};
const suiteName = 'guest is blocked from every protected route family';
const adoptionCases = {
  'P2-09': {name:'P2-09 initial error retries into the ready deck', anchors:[
    "listError: StateError('Synthetic list failure.')", "expect(find.text('Chưa tải được hồ sơ'), findsOneWidget)",
    'source.listError = null', "await tester.tap(find.text('Thử lại'))", 'expect(source.listQueries, hasLength(2))',
    "find.byKey(const ValueKey('adoption-card-$adoptionListingId'))", 'expectNoFlutterOverflow(tester)',
  ]},
  'P2-10': {name:'P2-10 generic error retries into the requested profile', anchors:[
    "detailError: StateError('Synthetic detail failure.')", "expect(find.text('Chưa tải được hồ sơ'), findsOneWidget)",
    'source.detailError = null', "await tester.tap(find.text('Thử lại'))", 'expect(source.detailCalls, hasLength(2))',
    "expect(find.byKey(const Key('adoption-profile-content')), findsOneWidget)", 'expectNoFlutterOverflow(tester)',
  ]},
};
function block(source, name) {
  const start = source.indexOf(`testWidgets('${name}'`);
  assert(start >= 0, `Missing case ${name}`);
  const next = source.indexOf('testWidgets(', start + 12);
  return source.slice(start, next < 0 ? undefined : next);
}
export function deriveProofs({authSource, adoptionSource, stdout, exitCode, sameSource}) {
  assert.equal(exitCode, 0, 'Failed Flutter run');
  assert.equal(sameSource, true, 'Source equivalence missing');
  const guard = block(authSource, suiteName);
  for (const anchor of ['session: null', 'for (final location in protectedLocations)',
    'harness.router.go(location)', 'await tester.pumpAndSettle()',
    'harness.router.routeInformationProvider.value.uri.path', "'/auth/login'",
    "reason: '$location must require a valid secure session.'"]) assert(guard.includes(anchor), anchor);
  assert(stdout.includes(`/${AUTH_TEST.replace('mobile/', '')}: ${suiteName}`), 'Missing executed route sweep');
  const literal = guard.match(/const protectedLocations = <String>\[([\s\S]*?)\];/);
  assert(literal, 'Missing route inventory');
  const routes = new Set([...literal[1].matchAll(/'([^']+)'/g)].map(m=>m[1]));
  const proofs = Object.entries(ROUTES).map(([family, route])=>{
    assert(routes.has(route), `Unexecuted route ${route}`);
    return {state_id:'UX-26', family_id:family, route, test_source:AUTH_TEST, test_name:suiteName,
      outcome:'Guest deep-link reaches production Login redirect; per-location assertion inside loop.',
      limits:family==='P1-11' ? ['Review sheet is guarded through its owning Vet Detail route, not a standalone route.'] : []};
  });
  for (const [family, spec] of Object.entries(adoptionCases)) {
    const actual = block(adoptionSource, spec.name);
    spec.anchors.forEach(anchor=>assert(actual.includes(anchor), `Missing outcome assertion: ${anchor}`));
    assert(stdout.includes(`/${ADOPTION_TEST.replace('mobile/', '')}: ${spec.name}`), `Unexecuted ${spec.name}`);
    proofs.push({state_id:'ST-02', family_id:family, test_source:ADOPTION_TEST, test_name:spec.name,
      outcome:'Actual Retry tap makes a second request and renders the requested owner content.',
      limits:['Widget/provider doubles; default-viewport recovery proof, not native network or every stress viewport.']});
  }
  return proofs;
}

export function publish() {
  const source = read(`${REL}/source-final.json`);
  assert.equal(fingerprint(inventory()), source.fingerprint, 'Live source drift');
  const result = read(`${REL}/reference-captures-final.result.json`);
  const text = p=>fs.readFileSync(path.resolve(ROOT,p),'utf8').replace(/^\uFEFF/,'');
  for(const file of [AUTH_TEST, ADOPTION_TEST]) {
    const pin = source.files.find(r=>r.path===file); assert(pin, file); verifyArtifact(pin);
  }
  const proofs = deriveProofs({authSource:text(AUTH_TEST), adoptionSource:text(ADOPTION_TEST),
    stdout:text(result.stdout), exitCode:result.exit_code, sameSource:true});
  const original = read(`${REL}/state-application-matrix.json`);
  const rows = structuredClone(original.rows);
  for(const proof of proofs) {
    const row = rows.find(r=>r.state_id===proof.state_id && r.family_id===proof.family_id);
    assert(row && row.status==='REVIEW_REQUIRED', 'Do not replace prior verdict');
    Object.assign(row, {status:'TESTED', reason:proof.outcome, proof,
      evidence:[ref(proof.test_source), ref(`${REL}/reference-captures-final.result.json`), ref(result.stdout),
        ref(`${REL}/source-final.json`), ...read(`${REL}/reference-execution-manifest.json`).rows.find(r=>r.id===proof.state_id).evidence]});
  }
  rows.flatMap(r=>r.evidence).forEach(verifyArtifact);
  const counts={total:rows.length,tested:rows.filter(r=>r.status==='TESTED').length,
    review_required:rows.filter(r=>r.status==='REVIEW_REQUIRED').length,
    reconciliation_required:rows.filter(r=>r.status==='RECONCILIATION_REQUIRED').length};
  let acceptance;
  try {acceptance=validateClosure(read(`${REL}/reference-execution-manifest.json`),rows,read(`${REL}/quality.json`));}
  catch(e) {acceptance={decision:'PARTIAL',reason:e.message,application_pending:counts.total-counts.tested,next_day_started:false};}
  assert.equal(acceptance.decision,'PARTIAL');
  const dest=`${REL}/application-review-r2`; assert(!fs.existsSync(path.join(ROOT,dest)), 'Fresh checkpoint required');
  fs.mkdirSync(path.join(ROOT,dest));
  const write=(name,value)=>fs.writeFileSync(path.join(ROOT,dest,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
  write('state-application-matrix.json',{day:116,source_fingerprint:source.fingerprint,
    predecessor:ref(`${REL}/state-application-matrix.json`),rows,counts});
  write('acceptance-validation.json',acceptance);
  write('proof-review.json',{mode:'SELF_CHECK',reviewed_at:new Date().toISOString(),reused_execution:ref(`${REL}/reference-captures-final.result.json`),
    input_equivalence:source.fingerprint,added_proofs:proofs,source_changes:0,external_writes:0,
    excluded_routes:['/rescue/map','/health/knowledge','/profile/notifications'],
    limits:['No new per-route screenshots or native device claims.','ST22 exhausted correction branch retained; not reopened.']});
  console.log(JSON.stringify({added:proofs.length,counts,acceptance,output:dest}));
}
if(import.meta.filename===path.resolve(process.argv[1]??'') && process.argv[2]==='publish') publish();
