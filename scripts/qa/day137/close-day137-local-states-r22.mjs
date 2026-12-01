import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { STATE_IDS, validateCase } from './day137-local-state-oracle-r22.mjs';

const root = path.resolve(import.meta.dirname, '../../..');
const control = 'output-evidence/security/day137/d137-local-state-controls-20261005-r22';
const runs = ['d137-local-states-20261005-r22', 'd137-local-states-20261005-r22b'];
const runRoot = id => `output-evidence/security/day137/${id}`;
const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const ref = p => { const b = fs.readFileSync(path.join(root, p)); return { path:p, bytes:b.length, sha256:createHash('sha256').update(b).digest('hex') }; };
const verify = r => { assert(r && !path.isAbsolute(r.path) && !r.path.split(/[\\/]/).includes('..'), 'UNSAFE_REF'); assert.deepEqual(ref(r.path), r, 'REF_DRIFT'); };
const write = (n, v) => fs.writeFileSync(path.join(root, control, n), JSON.stringify(v, null, 2)+'\n', {flag:'wx'});

export function validateCombined(packets, sourceFingerprint, verifyRef = verify, readRef = read) {
  assert.equal(packets.length, 2, 'TWO_VERSIONED_NATIVE_RUNS');
  const cases = [];
  for (const [i,p] of packets.entries()) {
    assert.equal(p.schemaVersion, 1); assert.equal(p.runId, runs[i], 'RUN_ID');
    assert.equal(p.sourceFingerprint, sourceFingerprint, 'SOURCE_ID');
    assert.equal(p.cloudAttempts, 0); assert.equal(p.fullDay137Acceptance, false);
    const expected = i === 0 ? STATE_IDS.slice(0,7) : STATE_IDS.slice(7);
    assert.deepEqual(p.cases.map(c=>c.id), expected, 'EXACT_PREFIX_SUFFIX');
    const producer = `backend/scripts/day137-local-states-proof-r22${i ? 'b' : ''}.ts`;
    verifyRef({path:producer, ...ref(producer)});
    assert.equal(p.producerHash, ref(producer).sha256, 'PRODUCER_ID');
    for (const c of p.cases) {
      for (const k of ['runId','sourceFingerprint','producerHash']) assert.equal(c[k],p[k], 'CASE_ID');
      verifyRef(c.checkpointRef);
      const copy = {...c}; delete copy.checkpointRef;
      assert.deepEqual(readRef(c.checkpointRef.path),copy, 'CHECKPOINT_ID');
      validateCase(c); cases.push(c);
    }
  }
  assert.deepEqual(cases.map(c=>c.id),STATE_IDS,'COMPLETE_UNIQUE_NINE');
  return {nativeCases:9, runtimeCalls:packets.reduce((n,p)=>n+p.runtimeCalls,0), cloudCalls:0,
    baselineBindingsAdded:0, fullDay137Acceptance:false};
}

export function close() {
  assert(!fs.existsSync(path.join(root,control,'acceptance-validation.json')), 'IMMUTABLE_CLOSURE');
  const source = read('output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json');
  source.files.forEach(verify);
  const packets = runs.map(id=>read(runRoot(id)+'/state-results.json'));
  const result = validateCombined(packets,source.sourceFingerprint);
  const negatives = [
    p=>p[0].runId='stale', p=>p[1].sourceFingerprint='wrong',
    p=>p[1].producerHash='wrong', p=>p[0].cases.pop(),
    p=>p[0].cases[0].native.account.value=59,
    p=>p[1].cases[0].native.activeSessionCount=1,
    p=>p[1].cases[1].native.defaultChecks=false,
    p=>p[0].cases[0].checkpointRef.sha256='wrong',
  ];
  for (const mutate of negatives) { const p=structuredClone(packets); mutate(p); assert.throws(()=>validateCombined(p,source.sourceFingerprint)); }
  const fixtures = runs.map(id=>read(runRoot(id)+'/fixture-cleanup.json'));
  fixtures.forEach(p=>{ assert.equal(p.verdict,'PASS'); assert.equal(p.remainingRows,0); assert.equal(p.redisRemaining,0); assert.equal(Object.keys(p.sqlAfter).length,28); assert(Object.values(p.sqlAfter).every(t=>t.count===0)); });
  const cleanup = runs.map(id=>read(runRoot(id)+'/cleanup.json'));
  cleanup.forEach(p=>{assert.equal(Object.keys(p).length,6); assert(Object.values(p).every(v=>v===true));});
  runs.forEach(id=>read(runRoot(id)+'/harness-provenance.json').files.forEach(verify));
  // The first runner aborts before summary emission. Its native Jest packet and
  // retained runner failure, not a fabricated success summary, are authoritative.
  for(const id of runs){ const db=read(runRoot(id)+'/db4-jest.json');
    assert.equal(db.success,true); assert.equal(db.numPassedTestSuites,4);
    assert.equal(db.numPassedTests,10); assert.equal(db.numPendingTests,0);
    assert.equal(db.numFailedTests,0); }
  const continuedDb=read(runRoot(runs[1])+'/db4-summary.json');
  assert.equal(continuedDb.testExit,0); assert.equal(continuedDb.apiExit,0);
  assert.match(read(runRoot(runs[0])+'/runner-first-failure.json').error,/exit 1/);
  const factory = read(control+'/auth-factory-regression.json');
  assert.equal(factory.redExit,1); assert.equal(factory.greenExit,0); factory.refs.forEach(verify);
  const firstFailure = read(runRoot(runs[0])+'/first-failure.json');
  assert.match(firstFailure.error,/production email-verification gateway is required/);
  const shell = 'C:/Users/duongnx/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/powershell/pwsh.exe';
  const command = `$ErrorActionPreference='Stop'; $r='${root.replaceAll('\\','/')}'; $own=@(31156,36064,15028,36208); $ports=@(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { $_.LocalPort -in @(55447,56387,55448) } | Select-Object LocalPort,OwningProcess); $processes=@(Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -in $own } | Select-Object ProcessId,CreationDate,ExecutablePath,CommandLine); $writers=@(Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -notin @($PID,${process.pid}) -and $_.CommandLine -match 'day137-local-states-proof-r22[b]?\\.ts' } | Select-Object ProcessId,CreationDate,CommandLine); $data=@('${runs[0]}','${runs[1]}' | ForEach-Object { [pscustomobject]@{runId=$_;exists=(Test-Path -LiteralPath ($r+'/output-evidence/security/day137/'+$_+'/runtime/postgres-data'))} }); [pscustomobject]@{capturedAt=(Get-Date).ToUniversalTime().ToString('o');ports=$ports;priorPidReadback=$processes;writers=$writers;data=$data} | ConvertTo-Json -Depth 6 -Compress`;
  const fresh = JSON.parse(execFileSync(shell,['-NoProfile','-Command',command],{encoding:'utf8',timeout:20000}));
  assert.equal(fresh.ports.length,0); assert.equal(fresh.writers.length,0); assert(fresh.data.every(d=>!d.exists));
  // A recycled PID is not an owned process; verify start time/command instead of terminating it.
  for (const p of fresh.priorPidReadback) assert(!p.CommandLine?.includes('/d137-local-states-20261005-r22/') && !p.CommandLine?.includes('/d137-local-states-20261005-r22b/'), 'OWNED_PROCESS_LIVE');
  const budget = read(control+'/request-budget.json'), envelope = read(control+'/envelope.json');
  assert(!budget.closedAt); assert.equal(budget.runtime,result.runtimeCalls); assert.equal(budget.runtime,91); assert.equal(budget.cloud,0);
  assert.equal(budget.deadlineMs,Date.parse(budget.startedAt)+1800000); assert(Date.now()<budget.deadlineMs,'ABSOLUTE_DEADLINE');
  assert.equal(envelope.runtimeCallsMax,220); assert.equal(envelope.cloudCallsMax,0);
  write('fresh-cleanup-readback.json',fresh);
  write('acceptance-validation.json',{verdict:'PASS_NINE_SCOPED_NATIVE_STATE_JOURNEYS',...result,
    sourceFingerprint:source.sourceFingerprint, requiredStates:STATE_IDS,
    packets:runs.map(id=>ref(runRoot(id)+'/state-results.json')), negativeControls:negatives.length,
    firstRunnerExit:1, continuationRunnerExit:0, wholeFirstRunnerPass:false,
    firstFailure:ref(runRoot(runs[0])+'/first-failure.json'),
    correction:'test-only native Auth gateway factory; RED1/GREEN0; exact final two groups only',
    independentReview:'NOT_COMPLETED_WORKER_CAPACITY_UNAVAILABLE', all59StateObligationsAccepted:false});
  write('cleanup-provenance-validation.json',{verdict:'PASS_OWNED_CLEANUP_AND_PROVENANCE',
    sourceFiles:source.files.length,sourceFingerprint:source.sourceFingerprint,fixtureRows:0,redisKeys:0,
    ownedCloudObjectsCreated:0,cloudCalls:0,cleanupPerRun:cleanup,freshReadback:ref(control+'/fresh-cleanup-readback.json'),
    fullDay137Acceptance:false});
  budget.closedAt=new Date().toISOString(); budget.closure='SCOPED_NINE_GROUPS_WITH_PRESERVED_FIRST_FAILURE';
  fs.writeFileSync(path.join(root,control,'request-budget.json'),JSON.stringify(budget,null,2)+'\n');
  write('envelope-closure.json',{startedAt:budget.startedAt,deadlineMs:budget.deadlineMs,closedAt:budget.closedAt,
    runtime:91,maximumRuntime:220,cloud:0,correctionCycles:1,clockReset:false,prefixReplay:false,
    unusedCallsDiscarded:129,fullDay137Acceptance:false});
  const files=[]; const walk=rel=>{for(const e of fs.readdirSync(path.join(root,rel),{withFileTypes:true})){const p=rel+'/'+e.name;if(e.isDirectory())walk(p);else files.push(ref(p));}};
  walk(control); runs.forEach(id=>walk(runRoot(id)));
  const extra=['scripts/qa/day137/close-day137-local-states-r22.mjs','backend/scripts/day137-native-auth-factory-r22b.ts','backend/scripts/day137-local-states-proof-r22.ts','backend/scripts/day137-local-states-proof-r22b.ts','scripts/qa/day137/day137-local-state-oracle-r22.mjs'];
  extra.forEach(p=>files.push(ref(p)));
  for(const f of files.filter(f=>/\.(json|log|md|ts|mjs)$/.test(f.path))) assert(!/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+|sb_secret_[A-Za-z0-9_-]+/.test(fs.readFileSync(path.join(root,f.path),'utf8')),'RAW_SECRET_SCAN');
  write('evidence-manifest.json',{schemaVersion:1,files,fileCount:files.length,sourceFingerprint:source.sourceFingerprint,
    rawJwtOrSupabaseSecretMatches:0,piiScope:'synthetic @pawmate.test fixtures; no comprehensive PII certification',fullDay137Acceptance:false});
  files.forEach(verify);
  write('freeze-validation.json',{verdict:'PASS_STABLE_SECOND_HASH_READ',files:files.length,manifest:ref(control+'/evidence-manifest.json'),fullDay137Acceptance:false});
  console.log(JSON.stringify({...result,files:files.length,firstRunnerExit:1,continuationRunnerExit:0}));
}
if(process.argv[1] && import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href) close();
