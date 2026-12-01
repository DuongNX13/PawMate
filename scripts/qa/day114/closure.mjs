import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,OUT,read,ref,inventory,write} from './evidence.mjs';
import {validate,checkPin} from './acceptance.mjs';

const manifest=read(path.join(OUT,'acceptance-manifest.json'));
const source=read(path.join(OUT,'source-final.json'));
const digest=files=>crypto.createHash('sha256').update(JSON.stringify(files)).digest('hex');
assert.equal(digest(inventory()),source.fingerprint);
const accepted=validate(manifest);
source.protected.forEach(checkPin);checkPin(read(path.join(OUT,'baseline.json')).dependency);
assert.equal(manifest.stress_visual_review.status,'FAIL');
assert.equal(manifest.final_day_gate,'BLOCKED_PENDING_PROTECTED_BOTTOM_NAV_STRESS_LAYOUT');
const first=manifest.artifacts.map(p=>ref(p.path));
await new Promise(resolve=>setTimeout(resolve,250));
assert.deepEqual(first,manifest.artifacts.map(p=>ref(p.path)),'Active artifact writer');
const logs=fs.readdirSync(OUT).filter(n=>/sealed[34]\.(stdout|stderr)\.log$/.test(n));
const secretFindings=logs.flatMap(n=>{
  const text=fs.readFileSync(path.join(OUT,n),'utf8');
  return /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|eyJ[a-zA-Z0-9_-]{20,}\.[a-zA-Z0-9_-]{20,}\.[a-zA-Z0-9_-]{20,}|AKIA[0-9A-Z]{16}/.test(text)?[n]:[];
});
assert.equal(secretFindings.length,0);
write('cleanup-validation.json',{decision:'PASS',source_fingerprint:source.fingerprint,
  input_delta:source.delta.length,protected_drift:0,historical_gate_drift:0,source_deletions:0,
  artifacts_stable:true,stability_wait_ms:250,external_writes:0,
  resources:{owned_emulator:0,owned_database:0,owned_mapping:0,owned_background_writer:0,
    method:'No such resources were created; foreground test/analyze/build/capture commands exited0. No claim about unrelated shared processes.'},
  secret_scan:{files:logs.length,findings:secretFindings,scope:'Key/JWT-pattern scan of final command logs only; not an exhaustive PII certification; test fixtures use synthetic identities'},
  timestamp:new Date().toISOString()});
write('visual-review.json',{mode:'SELF_CHECK',reviewer:'/root',source_fingerprint:source.fingerprint,
  standard_state_check:accepted,stress_layout:manifest.stress_visual_review,
  screenshots:manifest.artifacts.filter(r=>r.path.endsWith('.png')),
  limitations:['No independent reviewer completed: quota failures retained.',
    'No native Android/iOS/TalkBack/system-keyboard proof in this widget lane.']});
const gate={schema_version:1,gate_id:'D114-PROGRESS-20261013',day:114,decision:'BLOCKED',execution_status:'IMPLEMENTED_PENDING_LAYOUT_DEVIATION',
  timestamp:new Date().toISOString(),dependency:read(path.join(OUT,'baseline.json')).dependency,
  scope:'ST01..14 implementation; state-owner widget acceptance is not whole-app accessibility acceptance',
  source_fingerprint:source.fingerprint,acceptance:ref(path.join(OUT,'acceptance-validation.json')),
  manifest:ref(path.join(OUT,'acceptance-manifest.json')),quality:manifest.quality,
  cleanup:ref(path.join(OUT,'cleanup-validation.json')),visual:ref(path.join(OUT,'visual-review.json')),
  report:ref('docs/qa/day114/DAY114_CORE_STATES_REPORT.md'),
  blockers:[{id:'D114-LAYOUT-01',classification:'PREEXISTING_PROTECTED_COMPONENT',
    finding:manifest.stress_visual_review.finding,source:ref('mobile/lib/core/widgets/pawmate_bottom_nav.dart'),
    evidence:manifest.stress_visual_review.evidence,
    next_action:'Bounded shared-navigation large-text deviation; preserve five tabs, icons/colors/normal-scale anchor geometry; prove RED/GREEN and 320x568/text2 then rerun affected/full tests.'}],
  review:{mode:'SELF_CHECK',independent_review:'NOT_EXECUTED'},
  unavailable_checks:['Dart cyclomatic complexity','Native assistive device/platform checks'],
  next:{day:115,status:'NOT_STARTED_WAITING_D114_PASS'},next_day_started:false,release_approval:false};
const dest=path.join(ROOT,'docs/management/gates/D114-PROGRESS-20261013.json');
fs.writeFileSync(dest,JSON.stringify(gate,null,2)+'\n',{flag:'wx'});
assert.equal(read(dest).decision,'BLOCKED');assert.equal(read(dest).next_day_started,false);
write('publication-seal.json',{decision:'PASS_FOR_BLOCKED_STATUS_PUBLICATION',timestamp:new Date().toISOString(),
  files:[ref(dest),ref('docs/qa/day114/DAY114_CORE_STATES_REPORT.md'),
    ref('docs/qa/day114/DAY114_STATE_OWNER_MATRIX.md'),ref('docs/qa/day114/HARNESS_INCIDENTS.md'),
    ref('docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md'),
    ref('Knowledge log/knowledge_12-38_13-10-2026.md'),ref(path.join(OUT,'cleanup-validation.json')),
    ref(path.join(OUT,'visual-review.json')),ref(path.join(OUT,'acceptance-manifest.json'))]});
read(path.join(OUT,'publication-seal.json')).files.forEach(checkPin);
console.log(JSON.stringify({state_acceptance:accepted,day_gate:'BLOCKED',cleanup:'PASS',next_day_started:false}));
