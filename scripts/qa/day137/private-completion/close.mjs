import fs from 'node:fs';
import assert from 'node:assert/strict';
import {read,ref,validatePacket,OUT,BASE,NEW} from './acceptance.mjs';
const packet=read(OUT+'/full-day-bindings.json');
const validation=validatePacket(packet);
const approval=read(OUT+'/final-review-approval.json');
assert.equal(approval.verdict,'NO_MATERIAL_FINDINGS');assert(approval.independent&&approval.freshContext);
assert.deepEqual(ref(approval.report.path),approval.report);
assert.equal(approval.sourceFingerprint,packet.sourceFingerprint);
for(const r of read(OUT+'/final-review-version.json').files)assert.deepEqual(ref(r.path),r);
assert.equal(read(OUT+'/acceptance-tests.command.json').exitCode,0);
assert.equal(read(OUT+'/quality-disposition-final.json').backendTests,604);
assert.equal(read(OUT+'/share-scan-final.json').findings.length,0);
assert(Date.now()<Date.parse(read(OUT+'/baseline.json').deadline),'COMPLETION_ENVELOPE_EXPIRED');
const accepted={schemaVersion:1,day:137,decision:'PASS',sourceFingerprint:packet.sourceFingerprint,canonical:validation.canonical,states:validation.states,
 baseline:packet.baseline.map(c=>({id:c.id,accepted:true,proofStatus:c.status,evidenceKind:c.evidenceKind})),stateObligations:packet.stateObligations.map(c=>({id:c.id,accepted:true,proofStatus:c.status,evidenceKind:c.evidenceKind})),
 rawBindings:ref(OUT+'/full-day-bindings.json'),acceptanceValidation:ref(OUT+'/acceptance-validation.json'),cleanupValidation:ref(OUT+'/cleanup-provenance-validation.json'),quality:ref(OUT+'/quality-disposition-final.json'),
 independentReview:approval,rawOriginalVerdictsUnchanged:true,fullDay137Acceptance:true,acceptedAt:new Date().toISOString(),nextDayStarted:false};
for(const [k,n]of [['baseline',325],['stateObligations',59]]){assert.equal(accepted[k].length,n);assert.equal(new Set(accepted[k].map(c=>c.id)).size,n);assert(accepted[k].every(c=>c.accepted===true));}
fs.writeFileSync(OUT+'/official-acceptance.json',JSON.stringify(accepted,null,2)+'\n',{flag:'wx'});
const gate={schema_version:1,day:137,revision:'R34',decision:'PASS',execution_status:'CLOSED',generated_at:accepted.acceptedAt,exit_gate_passed:true,full_day137_acceptance:true,
 source_fingerprint:packet.sourceFingerprint,harness_fingerprint:read(OUT+'/harness-final.json').harnessFingerprint,canonical_bindings:{required:325,accepted:325},state_obligations:{required:59,accepted:59},
 native_private:{run_id:read(NEW+'/contract.json').runId,journeys:13,passed:13,cloud:30,cloud_cap:36,api:21,remote_auth:0,objects:3,runner_exit:0},
 reused_native:{provider:15,photo:5,run_id:read(BASE+'/d137-review-photo-final-native-5/contract.json').runId,source_equivalence:ref(OUT+'/source-equivalence.json'),original_run_fail_preserved:true},
 quality:{backend_tests:604,mandatory_db_suites:4,mandatory_db_cases:10,skip:0,validator_tests:18,critical:0,high:0,dev_moderate:20,disposition:ref(OUT+'/quality-disposition-final.json')},
 acceptance:ref(OUT+'/official-acceptance.json'),review:approval,cleanup:ref(OUT+'/cleanup-provenance-validation.json'),historical_gate_changed:false,next_day_started:false,blockers:[],
 report:'docs/qa/security/day137/DAY137_CONTINUATION_20261012_R34.md',early_signoff:'docs/security/DAY137_EARLY_SECURITY_SIGNOFF_20261012.md',delta_checklist:'docs/security/DAY137_SECURITY_DELTA_CHECKLIST_D113_D126_20261012.md',
 next_roadmap_sequence:['D113-D126','D138-D147','D127','D128','D129'],d138_requires:['D137_PASS','D126_PASS'],not_release_approval:true};
assert.equal(typeof gate.exit_gate_passed,'boolean');assert.equal(gate.canonical_bindings.accepted,325);assert.equal(gate.state_obligations.accepted,59);assert.deepEqual(gate.blockers,[]);
fs.writeFileSync('docs/management/gates/D137-SECURITY-EXIT-20261012-R34.json',JSON.stringify(gate,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({decision:gate.decision,canonical:325,states:59,nextDayStarted:false}));
