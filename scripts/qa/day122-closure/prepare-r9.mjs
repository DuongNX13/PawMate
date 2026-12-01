// Local instrumentation preparation only. Native budget needs explicit authority.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r9';
assert(!fs.existsSync(path.join(ROOT,rel)),'Do not reset a run');
assert(!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')));
const old=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const pins=inventory().filter(pin=>old.source.some(source=>source.path===pin.path));
assert.equal(pins.length,852);assert.equal(fingerprint(pins),old.source_fingerprint);
const history=[5,6,7,8].map(n=>ref(`output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r${n}/manifest.json`));
const files=['mobile/integration_test/day122_closure_stages.dart','mobile/integration_test/day122_closure_checkpoint.dart',
 'mobile/integration_test/day122_closure_journey_native_test.dart','mobile/test/qa/day122_closure_stage_test.dart',
 'scripts/qa/day122-closure/local-journey.mjs','scripts/qa/day122-closure/native-journey.mjs',
 'scripts/qa/day122-closure/isolated-build.mjs','scripts/qa/day122-closure/DeviceCanary.ps1'];
const out=path.join(ROOT,rel);fs.mkdirSync(path.join(out,'rollback'),{recursive:true});
for(const file of files)fs.copyFileSync(path.join(ROOT,file),path.join(out,'rollback',path.basename(file)),fs.constants.COPYFILE_EXCL);
fs.writeFileSync(path.join(out,'contract.json'),JSON.stringify({at:new Date().toISOString(),scope:'QA_ROUTE_FRAME_INSTRUMENTATION_LOCAL_PREPARATION',
 authority:'User continue Day122 authorizes in-scope local QA; separate bounded native approval requested asynchronously, not assumed',
 protected_files:852,source_fingerprint:fingerprint(pins),preimages:files.map(ref),historical_manifests:history,
 native_authority:'PENDING',max_builds:0,max_boots:0,max_native_entries:0,max_model_api_calls:0,
 local_goal:'Reject route safe-area mismatch and record actual route/control geometry after render; do not change production or redesign driver',
 stop:'First repeated local failure class after one evidence-based correction, source drift, native dispatch without explicit contract',
 rollback:'Restore only exact QA preimages; keep first failures and all historical manifests',day122:'BLOCKED',day123:'NOT_STARTED'},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({prepared:rel,source852:'UNCHANGED',native_authority:'PENDING'}));
