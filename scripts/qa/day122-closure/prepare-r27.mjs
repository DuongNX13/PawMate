import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';import {fingerprint} from '../day116/evidence.mjs';import {rows} from './fixture-plan-r27.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261110-r27',out=path.join(ROOT,rel);
const started='2026-11-10T06:35:36Z',deadline='2026-11-10T07:20:36Z';
assert(!fs.existsSync(out));assert(Date.now()<Date.parse(deadline)-20*60000);
const old=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261110-r26/contract.json');
assert.equal(read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261110-r26/cleanup.json').decision,'PASS');
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const original=inventory().filter(p=>baseline.source.some(q=>p.path===q.path));assert.equal(original.length,852);assert.equal(fingerprint(original),baseline.source_fingerprint);
for(const pin of [old.original_gate,old.avd_config])assert.deepEqual(ref(pin.path),pin);
const c={at:new Date().toISOString(),started_at:started,deadline,max_total_minutes:45,max_builds:1,max_boots:1,max_native_entries:7,max_native_corrections:0,max_model_api_calls:0,authorized:true,
 scope:'Native-render recapture of seven fixture/entry corrections only; no TalkBack input or retry of R26',rows,
 authority:'User ongoing Day122 completion request; ordinary QA fixtures, no production edit',
 source_fingerprint:baseline.source_fingerprint,original_gate:old.original_gate,avd_config:old.avd_config,
 inputs:['mobile/integration_test/day122_fixture_native_test.dart','mobile/integration_test/day122_fixture_config.dart','mobile/integration_test/day122_closure_recipes.dart','mobile/integration_test/day122_closure_checkpoint.dart','mobile/test/qa/day122_fixture_config_test.dart'].map(ref),
 history:ref('output-evidence/ui-v033-v034-runtime/day-122/publication-20261110-r26-terminal/manifest.json'),
 stop:'One build/boot; distinct rows in order. First failure stops batch; no correction. No case starts in last10min. TB branch remains stopped.',
 rollback:'Retain owned sandbox/evidence; source/cache/AVD unchanged. Snapshot settings/display then exact restore/readback and owned process cleanup; shared ADB retained.',day122:'BLOCKED',day123:'NOT_STARTED'};
fs.mkdirSync(out);for(const name of ['contract','native-authority'])fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(c,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({root:rel,started,deadline,rows:rows.length}));
