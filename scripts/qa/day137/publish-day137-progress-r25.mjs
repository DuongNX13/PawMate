import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { artifact, verifyReference } from './day137-provider-budget-r25.mjs';

const root=path.resolve(import.meta.dirname,'../../..');
const outRel='output-evidence/security/day137/d137-progress-20261006-r25';
const out=path.join(root,outRel); assert(!fs.existsSync(out)); fs.mkdirSync(out);
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const write=(p,v)=>fs.writeFileSync(path.join(root,p),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const ref=p=>artifact(root,p);
const readiness=read('output-evidence/security/day137/d137-provider-readiness-20261006-r25/validation.json');
const build=read('output-evidence/security/day137/d137-boundary-build-20261006-r25/validation.json');
assert.equal(readiness.tests.passed,76); assert.equal(readiness.commands.find(x=>x.id==='green').exit,0);
assert.equal(readiness.counterfactual.exit,1); assert.equal(build.productionCompileExit,0);
const source=read('output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json');
source.files.forEach(x=>verifyReference(root,x)); assert.equal(source.files.length,1107);
const reviewed={
 'scripts/qa/day137/day137-provider-budget-r25.mjs':'a4e27f3d0884eacf0a9721beb2579b2909b903dc61e9399af1a6cb88b754c199',
 'scripts/qa/day137/prepare-day137-provider-contract-r25.mjs':'d02d285f3b05dd65481ad68fa9089af253c21a712d05a0dedcef3d4e2cdf8e93',
 'scripts/qa/day137/Invoke-Day137FinalProvider-r25.ps1':'59f99500af3aaba4963666ea93a6e1e750684fd986d5adee38f374f51b6c931e',
 'scripts/qa/day137/close-day137-final-provider-r25.mjs':'33b12c84636b91a334e6ce528f2186b97f53a3d2569819d61a6b2770418959ee',
 'backend/scripts/day137-final-provider-proof-r25.ts':'43970ed5f5bb2ec56df413a5f9f038422f35ffd10ada17bfeeba1b69c95c8d20',
 'scripts/qa/day137/day137-provider-readiness-r25.test.mjs':'234b6a0b3a4e500b688c502e91a4ef8e1e9a52ee0c0d46ac17312ad93a33b581',
 'scripts/qa/day137/day137-budget-terminal-regression-r25.test.mjs':'889a799496bacfde9873e91df277059cedf5d6c026dfb8b8708f9006cfa37da8'};
for(const [p,h] of Object.entries(reviewed))assert.equal(ref(p).sha256,h,'REVIEW_TARGET_DRIFT');
const prev=read('docs/management/gates/D137-SECURITY-PROGRESS-20261006-R24C.json');
assert.equal(prev.latest_run.new_requests_allowed,false); assert.equal(prev.latest_run.clock_reset,false);
const report='docs/qa/security/day137/DAY137_CONTINUATION_20261006_R25.md';
for(const m of fs.readFileSync(path.join(root,report),'utf8').matchAll(/\]\(<([A-Z]:\/[^>]+)>\)/g))assert(fs.existsSync(m[1]),'BROKEN_ARTIFACT_LINK');
const gate={schema_version:1,day:137,decision:'BLOCKED',execution_status:'IN_PROGRESS',exit_gate_passed:false,next_day_started:false,
 generated_at:new Date().toISOString(),scope:'R25 local-only wiring and reconciliation; no fresh provider acceptance',
 previous_progress_gate:ref('docs/management/gates/D137-SECURITY-PROGRESS-20261006-R24C.json'),report:ref(report),
 source_fingerprint:prev.source_fingerprint,source_files_unchanged:1107,history_overwritten:false,
 cloud_calls:0,local_api_calls:0,services_started:0,model_evaluation_calls:0,production_changed:false,
 canonical_bindings:{accepted:305,required:325,remaining:20,promoted:0,reference:prev.canonical_bindings},
 local_tests:readiness.tests,counterfactual:readiness.counterfactual,compile_exit:0,provider_retested:false,
 state_reconciliation:{obligations:59,native_candidates:9,recipe_bound_not_accepted:44,without_native_proof:6,full_acceptance:false},
 independent_review:{timestamp:'NO_MATERIAL_FINDINGS_SCOPED_ONLY',wiring:'INCONCLUSIVE',fresh_context:true,same_model:true,root_verified_seven_target_hashes:true},
 quality:{complexity:'FAIL',violations:35,files:15,max:62,coverage_policy:'OPEN',online_audit_refreshed:false},
 blockers:prev.blockers.concat(['Wiring independent review INCONCLUSIVE: wrapper-child watchdog and cleanup traversal hypotheses require bounded proof, not confirmed product defects']),
 full_day137_acceptance:false};
function validate(g){
 for(const k of ['schema_version','day','decision','execution_status','exit_gate_passed','next_day_started','source_files_unchanged','cloud_calls','local_api_calls','services_started','production_changed','canonical_bindings','independent_review','full_day137_acceptance'])assert(Object.hasOwn(g,k),'MISSING_'+k);
 assert.equal(g.schema_version,1);assert.equal(g.day,137);assert.equal(g.decision,'BLOCKED');assert.equal(g.execution_status,'IN_PROGRESS');
 for(const k of ['exit_gate_passed','next_day_started','production_changed','full_day137_acceptance'])assert.equal(g[k],false,k);
 for(const k of ['cloud_calls','local_api_calls','services_started','model_evaluation_calls'])assert.equal(g[k],0,k);
 assert.deepEqual([g.canonical_bindings.accepted,g.canonical_bindings.required,g.canonical_bindings.remaining,g.canonical_bindings.promoted],[305,325,20,0]);
 assert.equal(g.independent_review.wiring,'INCONCLUSIVE'); assert.equal(g.quality.complexity,'FAIL');assert.equal(g.source_files_unchanged,1107);
}
validate(gate);
const negative=[];
for(const [id,change] of [['false-pass',g=>g.decision='PASS'],['day-advance',g=>g.next_day_started=true],['cloud-call',g=>g.cloud_calls=1],['canonical-promotion',g=>g.canonical_bindings.promoted=1],['review-upgrade',g=>g.independent_review.wiring='PASS'],['missing-key',g=>delete g.day],['wrong-type',g=>g.cloud_calls='0']]){const g=structuredClone(gate);change(g);assert.throws(()=>validate(g));negative.push(id);}
const gatePath='docs/management/gates/D137-SECURITY-PROGRESS-20261006-R25.json';write(gatePath,gate);validate(read(gatePath));
const refs=new Map();const add=p=>refs.set(p,ref(p));const walk=p=>{for(const e of fs.readdirSync(path.join(root,p),{withFileTypes:true})){const q=p+'/'+e.name;if(e.isDirectory())walk(q);else if(e.isFile())add(q);}};
for(const e of fs.readdirSync(path.join(root,'output-evidence/security/day137'),{withFileTypes:true}))if(e.isDirectory()&&e.name.includes('r25')&&e.name!=='d137-progress-20261006-r25')walk('output-evidence/security/day137/'+e.name);
for(const p of Object.keys(reviewed))add(p);
for(const p of [report,gatePath,'scripts/qa/day137/publish-day137-progress-r25.mjs','docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md','Knowledge log/knowledge_17-32_06-10-2026.md',gate.previous_progress_gate.path,gate.canonical_bindings.reference.path])add(p);
const manifest={schema_version:1,generated_at:new Date().toISOString(),artifacts:[...refs.values()]};
write(outRel+'/handoff-manifest.json',manifest);for(const x of manifest.artifacts)verifyReference(root,x);
write(outRel+'/handoff-validation.json',{verdict:'PASS_FROZEN_BLOCKED_HANDOFF_ONLY',full_day137_acceptance:false,gate_schema_valid:true,positive_controls:1,negative_controls_rejected:negative,artifact_count:manifest.artifacts.length,second_hash_read:true,source_files_unchanged:1107,review_target_hashes_stable:7,cloud_calls:0,services_started:0,independent_wiring_review:'INCONCLUSIVE',manifest:ref(outRel+'/handoff-manifest.json'),gate:ref(gatePath)});
console.log(JSON.stringify({verdict:'PASS_FROZEN_BLOCKED_HANDOFF_ONLY',artifacts:manifest.artifacts.length,negative_controls:negative.length,day137:'BLOCKED',cloud_calls:0}));
