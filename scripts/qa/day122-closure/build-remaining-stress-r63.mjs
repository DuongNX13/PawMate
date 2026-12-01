import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {ROOT, ref, read} from '../day113/reconcile.mjs';

const template=path.join(import.meta.dirname,'build-rescue-stress-r62.mjs');
const templatePin=ref(template);
assert.equal(templatePin.sha256,'8855c37fe6fb9c4dc1277db329fdf902b1781fb6da6f2e67db1e5a3e1cce50a8');
const target='integration_test/day122_closure_remaining_stress_qa_app.dart';
const stress='mobile/integration_test/day122_android_stress_test.dart';
const support='mobile/test/test_support/day119_detail_support.dart';
const contents=p=>fs.readFileSync(path.join(ROOT,p),'utf8').replace(/\r\n/gu,'\n');
const app=contents(`mobile/${target}`);
for(const [source,pattern] of [[stress,/class NativeStressVetFixture[\s\S]+?\n\}/u],
 [support,/const day119LongPetName = [^\n]+/u],[support,/List<AdoptionRequestSummary> day119Requests[\s\S]+?\n\];/u]]){
 const block=contents(source).match(pattern)?.[0];
 assert.ok(block&&app.includes(block),`Canonical fixture drift: ${source}`);
}
const prior='output-evidence/ui-v033-v034-runtime/day-122/rescue-stress-r62-20261118.json';
assert.equal(ref(prior).sha256,'50f820200f2739e433f25cf65da22d1734f2b877a151579854aebaef2b88019f');
assert.deepEqual(read(prior).visual,{PASS:99,FAIL:11,CAPTURE_REQUIRED:3});
let source=fs.readFileSync(template,'utf8').replace(/\r\n/gu,'\n').replaceAll('r62-build','r63-build')
 .replace('integration_test/day122_closure_rescue_stress_qa_app.dart',target);
const start=source.indexOf('const baseTarget'), end=source.indexOf('assert.ok(!fs.existsSync(out)');
assert.ok(start>=0&&end>start);
source=source.slice(0,start)+`const stressContract=ref(${JSON.stringify(stress)});
assert.equal(stressContract.sha256,'637081ca630b00cfdd6d8a17a7816cb23e22e914dda03eeaf674979f95cae818');
const fixture=[${JSON.stringify(support)},'mobile/test/visual/phase1_entry_golden_test.dart',
 'mobile/lib/features/onboarding/presentation/onboarding_screen.dart',
 'mobile/lib/features/vets/presentation/vet_map_screen.dart',
 'mobile/lib/features/adoption/presentation/my_adoption_requests_screen.dart'].map(ref);
for(const item of fixture)assert.deepEqual(item,baseline.source.find(pin=>pin.path===item.path));
`+source.slice(end);
source=source.replace('target,baseTarget,part,fake','target')
 .replace('fixture_part:ref(`mobile/${part}`),','build_driver:'+JSON.stringify(ref('scripts/qa/day122-closure/build-remaining-stress-r63.mjs'))+', template:'+JSON.stringify(templatePin)+',')
 .replace('RescueExpanded/Selected, canonical longContent fixture','Onboarding/VetMap/MyRequests, canonical fixture data');
assert.ok(!source.includes('baseTarget')&&!source.includes('${part}'));
const result=spawnSync(process.execPath,['--input-type=module','-'],{cwd:import.meta.dirname,input:source,stdio:['pipe','inherit','inherit'],windowsHide:true});
if(result.error)throw result.error;
process.exitCode=result.status??1;
