// Record actual image self-inspection before immutable R19 publication.
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,ref,read} from '../day113/reconcile.mjs';
const root='output-evidence/ui-v033-v034-runtime/day-122/closure-20261028-r19';
const native=`${root}/native/tb-adoption-chat-360`;
const write=(name,value)=>fs.writeFileSync(path.join(ROOT,root,`${name}.json`),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
write('visual-self-check',{
  at:new Date().toISOString(),reviewer:'Codex primary agent',independent_review:false,
  images:['1-adoption-profile','2-my-adoption-requests','3-shelter-chat'].map(n=>ref(`${native}/${n}.png`)),
  method:'Opened all three retained PNGs separately through image viewer. Original 1080x2400 files retained; viewer may resize display. Self-check only.',
  observations:[
    'Adoption profile: main CTA visible above system home indicator. Lower health/verification cards extend behind sticky CTA; scrolling coverage not proven by this still.',
    'My adoption requests: title, status, profile and chat actions visibly contained in card at this captured viewport.',
    'Shelter chat: composer and disabled send visible without keyboard; third quick reply extends off right edge in horizontal row. This still does not prove offscreen content reachability.',
  ],
  limits:'No full responsive acceptance, genuine TalkBack, live backend, audio, independent review or keyboard-stage visual approval. Fourth PNG rejected by bracket and excluded.'
});
write('first-failure-triage',{
  at:new Date().toISOString(),classification:'TEST_DEFECT',
  runtime:ref(`${native}/runtime-result.json`),
  stage:'chat-quick-reply-draft',accepted_checkpoints:3,expected:7,
  observation:'Native IME bottom inset changed 0 to 909 across fourth PNG; capture bracket correctly rejected it. No ACK issued for stage four.',
  source_evidence:ref('mobile/integration_test/day122_closure_capture_sync.dart'),
  causal_inference:'Keyboard intent helper only includes Health input stages, leaving Chat requested IME eligible for stable zero. Verify exact recipe and regression locally before correction.',
  prior_ack2:'Succeeded in this run; historical R17 unresolved transport failure retained, no deterministic transport root-cause fix claimed.',
  native_retry:false,production_correction:false,cleanup:read(`${root}/cleanup.json`).decision
});
console.log(JSON.stringify({review:ref(`${root}/visual-self-check.json`),triage:ref(`${root}/first-failure-triage.json`)}));
