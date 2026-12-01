// Read-only verification of sealed runtime; writes a separate publication receipt.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const run='output-evidence/ui-v033-v034-runtime/day-122/closure-20261023-r17';
const rel='output-evidence/ui-v033-v034-runtime/day-122/r17-publication-20261023', out=path.join(ROOT,rel);
assert(!fs.existsSync(out));
const check=p=>assert.deepEqual(ref(p.path),p);
const contract=read(`${run}/contract.json`);
assert(Date.now()<Date.parse(contract.deadline));
const manifest=ref(`${run}/manifest.json`); read(manifest.path).artifacts.forEach(check);
contract.historical.forEach(p=>{check(p);read(p.path).artifacts.forEach(check);});
check(contract.original_gate);check(contract.avd_config);
const diagnostic='output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261023-adb-observation';
const diagnosticManifest=ref(`${diagnostic}/manifest.json`);read(diagnosticManifest.path).artifacts.forEach(check);
const diagnosticValidation=read(`${diagnostic}/validation.json`);
assert.equal(diagnosticValidation.decision,'PASS_LOCAL_ALL_ADB_OBSERVATION_REGRESSION_ONLY');
assert.equal(diagnosticValidation.native_retest,'NOT_RUN');assert.equal(diagnosticValidation.transport_timeout_resolved,false);
diagnosticValidation.source_refs.forEach(check);
read(`${run}/preflight.json`).inputs.forEach(p=>{
 if(p.path==='scripts/qa/day122-closure/native-journey.mjs') {
  assert.deepEqual(diagnosticValidation.executed_host,p);check(diagnosticValidation.rollback);
  assert.equal(diagnosticValidation.rollback.bytes,p.bytes);assert.equal(diagnosticValidation.rollback.sha256,p.sha256);
 } else check(p);
});
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const source=inventory().filter(p=>baseline.source.some(q=>q.path===p.path));
assert.equal(source.length,852);assert.equal(fingerprint(source),contract.source_fingerprint);
for(const n of ['green','focused','analyze']) {const r=read(`${run}/${n}.json`);assert.equal(r.exit_code,0);r.inputs.forEach(check);}
assert.equal(read(`${run}/red.json`).exit_code,1);
assert.equal(read(`${run}/qa-build.json`).exit_code,0);
const apk=read(`${run}/apk.json`);check(apk.apk);apk.inputs.forEach(check);
const cleanup=read(`${run}/cleanup-provenance-validation.json`);assert.equal(cleanup.decision,'PASS_R17_PROVENANCE_AND_CLEANUP_ONLY');
const acceptance=read(`${run}/acceptance-validation.json`);
const auditRef=ref('output-evidence/ui-v033-v034-runtime/day-122/r15-publication-20261022/dependency-audit.json');
const audit=read(auditRef.path);audit.inputs.forEach(check);
const syntax=['launch-r17.mjs','close-r17.mjs','native-journey.mjs','isolated-build.mjs','ime-requested-r17.mjs','verify-r17-inputs.mjs','publish-r17.mjs','observed-adb.mjs','observed-adb.test.mjs','observed-adb-local.mjs'].map(n=>{
 const r=spawnSync(process.execPath,['--check',`scripts/qa/day122-closure/${n}`],{cwd:ROOT,encoding:'utf8',timeout:10000,windowsHide:true});assert.equal(r.status,0);return {file:n,exit_code:r.status};
});
const diff=spawnSync('git',['diff','--check','--','scripts/qa/day122-closure','mobile/integration_test/day122_closure_capture_sync.dart','mobile/integration_test/day122_closure_journey_native_test.dart','mobile/test/qa/day122_closure_capture_sync_test.dart','docs/goals/day122-android-closure/state.yaml'],{cwd:ROOT,encoding:'utf8',timeout:10000,windowsHide:true});assert.equal(diff.status,0);
const board=fs.readFileSync(path.join(ROOT,'docs/goals/day122-android-closure/state.yaml'),'utf8');
assert(board.includes('active_task: T003')&&board.includes('R17sealed')&&board.includes('Day123NOT_STARTED'));
const docs=['docs/qa/day122/DAY122_CLOSURE_R17_ANDROID_20261023.md','docs/goals/day122-android-closure/state.yaml','docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md',process.argv[2]].map(p=>{assert(p);return ref(p);});
let yamlParse='UNAVAILABLE_NO_INSTALL';
try {const {createRequire}=await import('node:module');const require=createRequire(path.join(ROOT,'backend/package.json'));assert.equal(require('yaml').parse(board).active_task,'T003');yamlParse='PASS';} catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
const validation={at:new Date().toISOString(),decision:'PASS_R17_SCOPED_PUBLICATION_ONLY',manifest,diagnostic_manifest:diagnosticManifest,diagnostic_native_retest:'NOT_RUN',transport_timeout_resolved:false,docs,source852_unchanged:true,gate_unchanged:true,avd_unchanged:true,historical_unchanged:true,syntax,targeted_diffcheck_exit:diff.status,yaml_parse:yamlParse,
 dependency_audit:{source:auditRef,fresh_audit:false,inputs_unchanged:true,exit_code:audit.exit_code,vulnerabilities:audit.vulnerabilities},
 candidate_integrated:true,apk:apk.apk,acceptance:acceptance.decision,fullDay122Acceptance:false,day122:'BLOCKED',day123:'NOT_STARTED',
 limits:['QA fixture/native render only, not genuine TalkBack/live backend/system proof','No independent visual review or full Flutter/backend regression','No fresh dependency audit, CI or complexity run; LSP unavailable; no installation']};
await new Promise(r=>setTimeout(r,250));check(manifest);read(manifest.path).artifacts.forEach(check);docs.forEach(check);
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'validation.json'),JSON.stringify(validation,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({validation:ref(`${rel}/validation.json`),acceptance:acceptance.decision}));
