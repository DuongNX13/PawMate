import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, OUT, ref, read, inventory} from './reconcile.mjs';

export const CASES = ['dependencies','no-product-change','traceability','focused-retest',
  'cross-feature','availability','quality','security-equivalence','cleanup'];
export function validateShape(m) {
  assert.equal(m.schema_version,1); assert.equal(m.day,113); assert.equal(m.milestone,'P2A');
  assert.equal(m.production_changes,0); assert.equal(m.external_writes,0);
  assert.equal(m.open_p0,0); assert.equal(m.open_p1,0); assert.equal(m.next_day_started,false);
  assert.equal(m.cases.length,CASES.length);
  assert.deepEqual(m.cases.map(c=>c.id).sort(),[...CASES].sort());
  for(const c of m.cases) {
    assert.equal(c.verdict,'PASS',c.id); assert(c.evidence.length>0,c.id);
    for(const r of c.evidence) {
      assert.equal(typeof r.path,'string'); assert.equal(typeof r.sha256,'string');
      assert(Number.isSafeInteger(r.bytes)&&r.bytes>=0); assert.equal(r.sha256.length,64);
    }
  }
  assert(m.artifacts.length>0);
  for(const r of m.artifacts) assert.deepEqual(ref(r.path),r,`Artifact drift ${r.path}`);
  return true;
}
const output=(name,value)=>fs.writeFileSync(path.join(OUT,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const local=p=>path.join(OUT,p);
const localRead=p=>read(local(p));
function command(name) {
  const r=localRead(name+'.result.json'); assert.equal(r.exit_code,0,name);
  assert(Date.parse(r.finished_at)>Date.parse(r.started_at),name);
  return [ref(local(name+'.result.json')),ref(r.stdout),ref(r.stderr)];
}
function flutterSummary(name) {
  const raw=fs.readFileSync(local(name+'.stdout.log'),'utf8');
  const match=raw.match(/\+(\d+)(?: ~(\d+))?: All tests passed!/);
  assert(match,`Missing terminal Flutter summary: ${name}`);
  return {passed:Number(match[1]),skipped:Number(match[2]||0),log:raw};
}
function mobileCoverage() {
  const bytes=fs.readFileSync(path.join(ROOT,'mobile/coverage/lcov.info'));
  fs.writeFileSync(local('mobile-lcov.info'),bytes,{flag:'wx'});
  const rows=bytes.toString('utf8').split(/\r?\n/);
  const sum=prefix=>rows.filter(r=>r.startsWith(prefix)).reduce((n,r)=>n+Number(r.slice(prefix.length)),0);
  const total=sum('LF:'),covered=sum('LH:'); assert(total>0);
  const pct=Math.floor(covered/total*10000)/100; assert(pct>=80);
  return {total,covered,line_percent:pct,evidence:ref(local('mobile-lcov.info'))};
}
function backendReuse() {
  const base='output-evidence/security/day137/d137-full-closure-20261007';
  const packet=base+'/final-campaign-preflight-20261009/product-missing-object-20261012';
  const quality=read(packet+'/quality-disposition-final.json');
  const refs=[quality.fullRegression,quality.fullCommand,quality.mandatoryDb,
    quality.mandatoryDbCommand,quality.qualityCleanup,quality.staticChecks];
  refs.forEach(r=>assert.deepEqual(ref(r.path),r));
  const full=read(quality.fullRegression.path), db=read(quality.mandatoryDb.path);
  assert(full.success&&full.numPassedTests===604&&full.numPendingTests===0);
  assert(db.success&&db.numPassedTests===10&&db.numPendingTests===0);
  const source=read(packet+'/source-candidate-9.json');
  const current=source.files.filter(r=>!r.path.startsWith('docs/'));
  current.forEach(r=>assert.deepEqual(ref(r.path),r));
  return {mode:'REUSED_EXACT_SOURCE_BUILD_TEST_LOCK_EQUIVALENCE',backend_full:604,db_cases:10,
    required_skip:0,source_files_checked:current.length,source_fingerprint:source.sourceFingerprint,
    coverage:quality.backendCoverage,artifacts:refs.concat([ref(packet+'/source-candidate-9.json'),
      ref(packet+'/quality-disposition-final.json')])};
}
if(process.argv[2]==='close') {
  const baseline=localRead('baseline.json');
  assert.deepEqual(inventory(),baseline.files,'Source/build/test/asset drift during Day113');
  const names=['mobile-focused','mobile-full-coverage','mobile-analyze','backend-focused',
    'backend-build','backend-lint','preference-contract','backend-audit-high'];
  const commands=names.flatMap(command);
  const focused=flutterSummary('mobile-focused'),full=flutterSummary('mobile-full-coverage');
  assert.equal(focused.passed,184); assert.equal(focused.skipped,0); assert.equal(full.passed,902);
  assert.equal(full.skipped,1); assert(full.log.includes('Skip: Requires the local PawMate backend and seeded mobile E2E account.'));
  assert(full.log.includes('disabled Rescue routes fail closed without showing case data'));
  assert(full.log.includes('Adoption chat requires consent before sharing a phone number'));
  const jest=localRead('backend-focused-jest.json');
  assert(jest.success&&jest.numPassedTests===159&&jest.numPendingTests===0&&jest.numFailedTests===0);
  const assertions=jest.testResults.flatMap(r=>r.assertionResults);
  const required=['fails closed before auth, quota, or service work when Rescue is disabled',
    'keeps non-Rescue media purposes available while Rescue create is off',
    'never reads storage for a nonparticipant or revoked participant'];
  required.forEach(name=>assert(assertions.some(t=>t.title===name&&t.status==='passed'),name));
  const audit=read(local('backend-audit-high.stdout.log'));
  assert.equal(audit.metadata.vulnerabilities.high,0); assert.equal(audit.metadata.vulnerabilities.critical,0);
  const g6=read('docs/management/gates/D58-EXIT-20260729.json'); assert.equal(g6.g6,'SIGNED'); assert.equal(g6.status,'PASS');
  const cleanup=localRead('cleanup-observation.json'); assert.equal(cleanup.matching_run_writers,0);
  assert.equal(cleanup.owned_emulators_started,0); assert.equal(cleanup.owned_databases_started,0);
  const reuse=backendReuse(),coverage=mobileCoverage();
  output('source-final.json',{verdict:'PASS',files:683,differences:[],
    baseline:ref(local('baseline.json')),bottom_nav:ref('mobile/lib/core/widgets/pawmate_bottom_nav.dart')});
  output('source-equivalence.json',{verdict:'PASS',day113_delta:[],day112_delta:baseline.day112_to_current_drift,
    historical_android:'HISTORY_ONLY_NOT_CURRENT_BUILD_EQUIVALENT',security:reuse,
    current_mobile:{focused:focused.passed,full:full.passed,skipped:full.skipped,coverage},
    proof_invalidation:'No Day113 source delta. D137 exact code/test/build/lock pins still match. D112 device is not relabeled current.'});
  const base=ref(local('baseline.json')),src=ref(local('source-final.json')),
    eq=ref(local('source-equivalence.json')),c=ref(local('cleanup-observation.json'));
  const resultRef=n=>ref(local(n+'.result.json'));
  const evidence=[
    [base], [src], [ref('docs/qa/day113/DAY113_TRACEABILITY_MATRIX.md')],
    [resultRef('mobile-focused'),resultRef('backend-focused'),ref(local('backend-focused-jest.json'))],
    [resultRef('mobile-full-coverage'),resultRef('backend-focused')],
    [ref('docs/management/gates/D58-EXIT-20260729.json'),resultRef('backend-focused'),resultRef('mobile-full-coverage')],
    [resultRef('mobile-analyze'),resultRef('backend-build'),resultRef('backend-lint'),resultRef('preference-contract'),resultRef('backend-audit-high'),coverage.evidence],
    [eq,...reuse.artifacts], [c,src]
  ];
  const artifacts=[...commands,base,src,eq,c,coverage.evidence,ref(local('backend-focused-jest.json')),
    ref('docs/qa/day113/DAY113_ENTRY_CONTRACT.md'),ref('docs/qa/day113/DAY113_TRACEABILITY_MATRIX.md'),
    ...reuse.artifacts,ref('scripts/qa/day113/reconcile.mjs'),ref('scripts/qa/day113/acceptance.mjs')];
  const manifest={schema_version:1,day:113,milestone:'P2A',decision:'PASS',closed_at:new Date().toISOString(),
    run_id:path.basename(OUT),production_changes:0,external_writes:0,open_p0:0,open_p1:0,next_day_started:false,
    cases:CASES.map((id,i)=>({id,verdict:'PASS',evidence:evidence[i]})),artifacts,
    tests:{mobile_focused:184,mobile_full:902,mobile_skip:1,backend_focused:159,backend_reuse:reuse,coverage},
    review:{independent:'UNAVAILABLE_WORKSPACE_CREDITS',dispatches:1,retries:0,
      self_check:'EXECUTED',required_by_day113_contract:false},
    residuals:['One existing local-backend mobile logout skip, not PASS.',
      '20 Moderate development advisories retain Day137 disposition until 2026-10-26; not release approval.',
      'No new Android/iOS/TalkBack/VoiceOver or cloud proof claimed; responsive/platform lanes remain later Days.']};
  validateShape(manifest); output('acceptance-manifest.json',manifest);
  output('acceptance-validation.json',{verdict:'PASS',case_count:9,artifact_count:artifacts.length,
    manifest:ref(local('acceptance-manifest.json')),validated_at:new Date().toISOString()});
  output('cleanup-validation.json',{verdict:'PASS',source_drift:0,source_files:683,
    owned_resource_residuals:0,observation:c,gate112:baseline.gate112,gate137:baseline.gate137});
  console.log(JSON.stringify({decision:'PASS',cases:9,mobile:902,skip:1,backend:159,coverage}));
}
