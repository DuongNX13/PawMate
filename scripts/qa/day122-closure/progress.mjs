import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT, read, ref, inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const root='output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4';
const baseline=read(`${root}/baseline.json`),source=inventory();
const originals=source.filter(file=>baseline.source.some(pin=>pin.path===file.path));
assert.equal(originals.length,baseline.source.length);
assert.equal(fingerprint(originals),baseline.source_fingerprint);
const additions=source.filter(file=>!baseline.source.some(pin=>pin.path===file.path));
assert(additions.every(file=>file.path==='mobile/test/qa/day122_closure_recipe_test.dart'));
const names=['guard-counterfactual-red','guard-green','pet-counterfactual-red','scroll-counterfactual-red','closure-final-widget-green','closure-final-analyze-correction','dt08-qa-build'];
const results=names.map(name=>({name,...read(`${root}/local/${name}.json`),receipt:ref(`${root}/local/${name}.json`)}));
for(const result of results)assert.equal(result.exit_code,result.expected_exit_code);
const record={at:new Date().toISOString(),task:'T003',status:'IN_PROGRESS',day122:'BLOCKED',day123:'NOT_STARTED',
 protected_source:{files:originals.length,fingerprint:fingerprint(originals),unchanged:true},new_qa_inventory:additions,
 local:{validator_tests:31,widget_tests:7,analyze:'PASS',red_green:['Historical DT08 wrong-screen rejection','Dog image fixture','Owning nested scroll'],results},
 limitations:['Local validators check contracts, not authenticity of native media without artifact review',
  'Seven TalkBack entry/action recipes and real collector/input readiness remain incomplete',
  'Native permission cases not run','No new visual row accepted','No full regression/coverage/dependency audit claim'],
 device:{apk:read(`${root}/device-canary/apk.json`).apk,first_command:read(`${root}/device-canary/runtime-result.json`),
  second_command:'Application setUpAll failed: APK missing AssetManifest.bin; raw driver/logcat retained; finalizer threw during owned process cleanup',
  cleanup:read(`${root}/device-canary/cleanup.json`),source:ref(`${root}/device-canary/asset-first-failure.md`)},
 next:'Inspect asset-correction build ZIP before any new device launch. If still missing, stop packaging branch and preserve build evidence. Continue other independent W2 readiness work.'};
const target=path.join(ROOT,root,'w2-progress-01.json');
fs.writeFileSync(target,JSON.stringify(record,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({progress:ref(`${root}/w2-progress-01.json`),protected_source:record.protected_source,day122:'BLOCKED'}));
