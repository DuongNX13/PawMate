// Coordinator self-check of originals already opened with view_image.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {ROOT,read,ref} from '../day113/reconcile.mjs';
import {journeyPlan} from './journey-contract.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261023-r17',out=path.join(ROOT,rel);
assert(!fs.existsSync(path.join(out,'manifest.json')));
const contract=read(`${rel}/contract.json`),images=[];
for(const j of contract.journeys){
 const n=`${rel}/native/${j.toLowerCase()}-360`,r=read(`${n}/runtime-result.json`),plan=journeyPlan(j,'11111111-1111-4111-8111-111111111111');
 for(let i=0;i<r.checkpoints;i++)images.push(ref(`${n}/${i+1}-${plan[i].stage}.png`));
}
assert.equal(images.length,20);
const unack=ref(`${rel}/native/tb-adoption-chat-360/2-my-adoption-requests.png`);
const write=(n,v)=>fs.writeFileSync(path.join(out,`${n}.json`),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
write('visual-self-check',{at:new Date().toISOString(),images,independent_review:false,
 originals_opened:[...images,unack],original_resolution:[1080,2400],tool_preview_resolution:[922,2048],
 notes:[
  {owner:'TB-HEALTH',stage:'reminder-editor-empty',observation:'Keyboard and Save CTA visible. Repeat-field content extends behind sticky action at this scroll position.',status:'SCROLL_AND_LAYOUT_REVIEW_REQUIRED'},
  {owner:'TB-HEALTH',stage:'reminder-api-validation',observation:'Red validation message sits at IME boundary and is not fully readable at this captured position.',status:'VISUAL_FINDING_OPEN_NOT_FIXED'},
  {owner:'TB-HEALTH',stage:'reminder-calendar',observation:'Last week column is very close to right viewport edge; no full responsive proof.',status:'NEEDS_GEOMETRY_REVIEW'},
  {owner:'TB-NOTIFICATIONS',stage:'retry-empty',observation:'Empty-state copy extends below initial viewport behind bottom navigation. Full scroll not captured.',status:'SCROLL_PROOF_REQUIRED'},
  {owner:'TB-RESCUE',stage:'home-expanded',observation:'Only first three rows visible at endpoint. Remaining rows and full scroll require separate proof.',status:'SCROLL_PROOF_REQUIRED'},
  {owner:'TB-ADOPTION-CHAT',stage:'my-adoption-requests',observation:'PNG and bracket valid, host ACK prepared, delivery failed during adb push. Not an accepted checkpoint.',status:'UNACKNOWLEDGED_TRANSPORT_FAILURE'}
 ],limits:['Self-check, not independent review','No full nested scroll/font2/113-responsive acceptance','QA fixtures, no live map/backend/TalkBack proof'],fullDay122Acceptance:false});
const failure=read(`${rel}/native/tb-adoption-chat-360/runtime-result.json`);
assert.match(failure.failure,/at push/);assert.match(failure.failure,/ETIMEDOUT/);assert.equal(failure.checkpoints,1);
write('failure-triage',{at:new Date().toISOString(),classification:'UNRESOLVED_TRANSPORT_FAILURE',operation:'adb push host ACK2 to emulator temporary path',timeout_ms:15000,
 source_location:'scripts/qa/day122-closure/native-journey.mjs:51',runtime:ref(`${rel}/native/tb-adoption-chat-360/runtime-result.json`),
 packet:ref(`${rel}/native/tb-adoption-chat-360/2-my-adoption-requests-request.json`),png:unack,
 bracket:ref(`${rel}/native/tb-adoption-chat-360/2-my-adoption-requests-capture-bracket.json`),host_ack:ref(`${rel}/native/tb-adoption-chat-360/ack-2.json`),
 remote_ack_delivery:'UNKNOWN_NOT_ACCEPTED',accepted_checkpoints:1,expected:7,
 first_failure_preserved:true,native_retry:false,product_defect_proven:false,
 cause_limits:'Shell observer does not wrap adb push. Runtime retains stack but not structured native error streams/arguments. Do not infer timeout cause or fix by increasing timeout.',
 requested_ime_fix:{native_health:'6_OF_6',expected_actual_bottom_inset:909,checkpoint3_wait_ms:read(`${rel}/native/tb-health-360/3-reminder-editor-empty-request.json`).capture_stability.wait_ms},
 day122:'BLOCKED',day123:'NOT_STARTED'});
console.log(JSON.stringify({reviewed_originals:21,acked:20,unacknowledged:1}));
