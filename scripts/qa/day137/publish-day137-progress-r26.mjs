import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { artifact, verifyReference } from './day137-provider-budget-r26.mjs';

const root=path.resolve(import.meta.dirname,'../../..');
const outRel='output-evidence/security/day137/d137-progress-20261006-r26';
const out=path.join(root,outRel);assert(!fs.existsSync(out),'FRESH_PUBLICATION_REQUIRED');fs.mkdirSync(out);
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const ref=p=>artifact(root,p);
const write=(p,v)=>fs.writeFileSync(path.join(root,p),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const source=read('output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json');
source.files.forEach(x=>verifyReference(root,x));assert.equal(source.files.length,1107);
const old=read('docs/management/gates/D137-SECURITY-PROGRESS-20261006-R25.json');
const historical=read('output-evidence/security/day137/d137-progress-20261006-r25/handoff-manifest.json');
const ledger='docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md';
const excluded=historical.artifacts.filter(x=>x.path===ledger);assert.equal(excluded.length,1);
historical.artifacts.filter(x=>x.path!==ledger).forEach(x=>verifyReference(root,x));
const readiness=read('output-evidence/security/day137/d137-harness-readiness-20261006-r26/validation.json');
assert.deepEqual(readiness.tests,{passed:99,failed:0,skipped:0});
for(const id of ['green','typecheck','parser','prepare'])assert.equal(readiness.commands.find(x=>x.id===id)?.exit,0,id);
for(const id of ['red-latch','pending-preflight'])assert.equal(readiness.commands.find(x=>x.id===id)?.exit,1,id);
assert.equal(readiness.latchCounterfactual.intendedFailure,true);assert.equal(readiness.budgetNotStarted,true);
verifyReference(root,readiness.cleanupRedGreen);verifyReference(root,readiness.pidProof);
const pending='output-evidence/security/day137/d137-final-provider-controls-20261006-r26-prepared';
assert.equal(read(pending+'/contract.json').authorityStatus,'PENDING_FRESH_EXACT_SCOPE');
assert(!fs.existsSync(path.join(root,pending,'request-budget.json')),'BUDGET_MUST_NOT_START');
const shell='C:/Users/duongnx/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/powershell/pwsh.exe';
const command="$ErrorActionPreference='Stop';$p=@(Get-CimInstance Win32_Process|Where-Object{$_.Name -eq 'node.exe' -and ($_.CommandLine -like '*day137-inert-process-r26*' -or $_.CommandLine -like '*day137-final-provider-proof-r26*')});@{count=$p.Count;capturedAt=[DateTimeOffset]::UtcNow.ToString('o');processes=@($p|Select-Object ProcessId,CreationDate,ExecutablePath,CommandLine)}|ConvertTo-Json -Depth 5;if($p.Count){exit 1}";
const startedAt=new Date().toISOString();const processCheck=spawnSync(shell,['-NoProfile','-Command',command],{cwd:root,encoding:'utf8',timeout:15000});
fs.writeFileSync(path.join(out,'process-readback.stdout.log'),processCheck.stdout??'',{flag:'wx'});
fs.writeFileSync(path.join(out,'process-readback.stderr.log'),processCheck.stderr??'',{flag:'wx'});
write(outRel+'/process-readback.command.json',{exe:shell,args:['-NoProfile','-Command',command],startedAt,endedAt:new Date().toISOString(),exit:processCheck.status,error:processCheck.error?.message??null});
assert.equal(processCheck.error,undefined);assert.equal(processCheck.status,0);assert.equal(JSON.parse(processCheck.stdout).count,0);
write(outRel+'/independent-review-unavailable.json',{
 reviewer:'/root/r26_harness_independent_review',context:'fork_turns=none; same model',verdict:'UNAVAILABLE_NOT_COMPLETED',
 runtimeError:'Fatal error: application network permission was revoked',reportProduced:false,
 inventoryWorker:'/root/r26_remaining_acceptance_inventory',inventoryError:'Usage limit',inventoryReportProduced:false,
 redispatched:false,modelChanged:false,fullDaySignoff:false,
 evidenceScope:'Tool-returned agent terminal errors; not a reviewer finding or acceptance verdict'
});
const report='docs/qa/security/day137/DAY137_CONTINUATION_20261006_R26.md';
for(const m of fs.readFileSync(path.join(root,report),'utf8').matchAll(/\]\(<([A-Z]:\/[^>]+)>\)/g))assert(fs.existsSync(m[1]),'BROKEN_ARTIFACT_LINK');
const gate={schema_version:1,day:137,decision:'BLOCKED',execution_status:'IN_PROGRESS',exit_gate_passed:false,next_day_started:false,
 generated_at:new Date().toISOString(),scope:'R26 local cleanup correction and inert PID proof only; independent review unavailable',
 previous_progress_gate:ref('docs/management/gates/D137-SECURITY-PROGRESS-20261006-R25.json'),report:ref(report),
 source_fingerprint:source.sourceFingerprint,source_files_unchanged:1107,history_overwritten:false,
 cloud_calls:0,local_api_calls:0,model_evaluation_calls:0,services_started:0,production_changed:false,
 canonical_bindings:old.canonical_bindings,local_tests:readiness.tests,compile_exit:0,provider_retested:false,
 cleanup_regression:{confirmed_defect:true,red_exit:1,green_exit:0,helper_tests:17,reference:readiness.cleanupRedGreen},
 latch_counterfactual:readiness.latchCounterfactual,pid_proof:{reference:readiness.pidProof,legacy_orphan:'NOT_REPRODUCED_NO_DEFECT_CLAIM',scope:'Inert local fixture only'},
 independent_review:{status:'UNAVAILABLE_NOT_COMPLETED',reviewer:'/root/r26_harness_independent_review',fresh_context:true,same_model:true,report_produced:false,reference:ref(outRel+'/independent-review-unavailable.json')},
 state_reconciliation:old.state_reconciliation,quality:old.quality,blockers:old.blockers.slice(0,4).concat(['Fresh-context R26 scoped review unavailable: agent network-permission failure; inventory worker usage limit. No acceptance verdict obtained.']),
 full_day137_acceptance:false};
function validate(g){
 for(const [k,t] of Object.entries({schema_version:'number',day:'number',decision:'string',execution_status:'string',exit_gate_passed:'boolean',next_day_started:'boolean',source_files_unchanged:'number',cloud_calls:'number',local_api_calls:'number',model_evaluation_calls:'number',services_started:'number',production_changed:'boolean',provider_retested:'boolean',full_day137_acceptance:'boolean'})){assert(Object.hasOwn(g,k),'MISSING_'+k);assert.equal(typeof g[k],t,k);}
 assert.equal(g.schema_version,1);assert.equal(g.day,137);assert.equal(g.decision,'BLOCKED');assert.equal(g.execution_status,'IN_PROGRESS');
 for(const k of ['exit_gate_passed','next_day_started','production_changed','provider_retested','full_day137_acceptance'])assert.equal(g[k],false,k);
 for(const k of ['cloud_calls','local_api_calls','model_evaluation_calls','services_started'])assert.equal(g[k],0,k);
 assert.equal(g.source_files_unchanged,1107);assert.deepEqual(g.local_tests,{passed:99,failed:0,skipped:0});
 assert.deepEqual([g.canonical_bindings.accepted,g.canonical_bindings.required,g.canonical_bindings.remaining,g.canonical_bindings.promoted],[305,325,20,0]);
 assert.equal(g.independent_review.status,'UNAVAILABLE_NOT_COMPLETED');assert.equal(g.independent_review.report_produced,false);
 assert.equal(g.pid_proof.legacy_orphan,'NOT_REPRODUCED_NO_DEFECT_CLAIM');assert.equal(g.quality.complexity,'FAIL');assert.equal(g.quality.coverage_policy,'OPEN');
 assert.equal(g.cleanup_regression.red_exit,1);assert.equal(g.cleanup_regression.green_exit,0);assert(Array.isArray(g.blockers)&&g.blockers.length===5);
}
validate(gate);const negative=[];
for(const [id,change] of [['false-pass',g=>g.decision='PASS'],['day-advance',g=>g.next_day_started=true],['cloud-call',g=>g.cloud_calls=1],['canonical-promotion',g=>g.canonical_bindings.promoted=1],['review-upgrade',g=>g.independent_review.status='PASS'],['unproven-orphan',g=>g.pid_proof.legacy_orphan='CONFIRMED'],['missing-key',g=>delete g.day],['wrong-type',g=>g.cloud_calls='0']]){const mutation=structuredClone(gate);change(mutation);assert.throws(()=>validate(mutation));negative.push(id);}
const gatePath='docs/management/gates/D137-SECURITY-PROGRESS-20261006-R26.json';write(gatePath,gate);validate(read(gatePath));
const ledgerSnapshot=outRel+'/execution-ledger-snapshot.md';fs.copyFileSync(path.join(root,ledger),path.join(root,ledgerSnapshot),fs.constants.COPYFILE_EXCL);
const refs=new Map();const add=p=>refs.set(p,ref(p));const walk=p=>{for(const e of fs.readdirSync(path.join(root,p),{withFileTypes:true})){const q=p+'/'+e.name;if(e.isDirectory())walk(q);else if(e.isFile())add(q);}};
for(const e of fs.readdirSync(path.join(root,'output-evidence/security/day137'),{withFileTypes:true}))if(e.isDirectory()&&e.name.includes('r26')&&e.name!=='d137-progress-20261006-r26')walk('output-evidence/security/day137/'+e.name);
for(const d of ['scripts/qa/day137','backend/scripts'])for(const e of fs.readdirSync(path.join(root,d),{withFileTypes:true}))if(e.isFile()&&e.name.includes('r26'))add(d+'/'+e.name);
for(const p of [report,gatePath,ledgerSnapshot,'Knowledge log/knowledge_18-04_06-10-2026.md',gate.previous_progress_gate.path,gate.canonical_bindings.reference.path,outRel+'/independent-review-unavailable.json',outRel+'/process-readback.stdout.log',outRel+'/process-readback.stderr.log',outRel+'/process-readback.command.json'])add(p);
const manifest={schema_version:1,generated_at:new Date().toISOString(),artifacts:[...refs.values()],liveMutableLedgerExcluded:true,ledgerSnapshot};
write(outRel+'/handoff-manifest.json',manifest);manifest.artifacts.forEach(x=>verifyReference(root,x));source.files.forEach(x=>verifyReference(root,x));
write(outRel+'/handoff-validation.json',{verdict:'PASS_FROZEN_BLOCKED_HANDOFF_ONLY',full_day137_acceptance:false,gate_schema_valid:true,positive_controls:1,negative_controls_rejected:negative,artifact_count:manifest.artifacts.length,second_hash_read:true,source_files_unchanged:1107,historical_artifacts_unchanged:historical.artifacts.length-1,historical_exception:'Only mutable ledger append; exact snapshot retained',cloud_calls:0,services_started:0,independent_review:'UNAVAILABLE_NOT_COMPLETED',manifest:ref(outRel+'/handoff-manifest.json'),gate:ref(gatePath)});
console.log(JSON.stringify({verdict:'PASS_FROZEN_BLOCKED_HANDOFF_ONLY',artifacts:manifest.artifacts.length,negative_controls:negative.length,day137:'BLOCKED',cloud_calls:0,review:'UNAVAILABLE_NOT_COMPLETED'}));
