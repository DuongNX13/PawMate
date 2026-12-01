// Local preparation receipt, not an Android acceptance or native-budget renewal.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r9';
const out=path.join(ROOT,rel), contract=read(`${rel}/contract.json`);
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const check=pin=>assert.deepEqual(ref(pin.path),pin,`Changed pin ${pin.path}`);
assert(!fs.existsSync(path.join(out,'local-verification.json')),'No overwriting local verification');
assert(!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')));
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const source=inventory().filter(pin=>baseline.source.some(old=>old.path===pin.path));
assert.equal(source.length,852);assert.equal(fingerprint(source),contract.source_fingerprint);
contract.historical_manifests.forEach(check);
const receipt=(name,exit,signal,current)=>{
 const value=read(`${rel}/local/${name}.json`);assert.equal(value.exit_code,exit);assert.equal(value.error,null);
 value.logs.forEach(check);if(current)value.inputs.forEach(check);
 const stdout=fs.readFileSync(path.join(ROOT,value.logs[0].path),'utf8');assert(stdout.includes(signal));
 return {pin:ref(`${rel}/local/${name}.json`),stdout};
};
const red=receipt('route-readiness-red',1,'View equality alone cannot establish route padding readiness',false);
const green=receipt('route-readiness-green',0,'+1: All tests passed!',false);
const focused=receipt('instrumented-focused',0,'+36: All tests passed!',true);
const analyze=receipt('instrumented-analyze',0,'No issues found!',true);
const commandFailure=read(`${rel}/local/route-padding-red.json`);
assert.equal(commandFailure.exit_code,79);assert.match(fs.readFileSync(path.join(ROOT,commandFailure.logs[0].path),'utf8'),/No tests ran/);
const callbacks=focused.stdout.split(/\r?\n/).filter(line=>line.startsWith('D122_STAGE ')).map(line=>JSON.parse(line.slice(11)));
assert.equal(callbacks.length,41);assert(callbacks.every(row=>row.route_media&&Array.isArray(row.control_geometry)));
const tests=['checkpoint','runtime-guards','process-lifecycle','journey-contract','native-metrics','frame-contract'];
const args=['--experimental-test-coverage','--test',...tests.map(file=>`scripts/qa/day122-closure/${file}.test.mjs`)];
const started=new Date().toISOString();
const result=spawnSync(process.execPath,args,{cwd:ROOT,encoding:'utf8',timeout:30000,windowsHide:true});
for(const stream of ['stdout','stderr'])fs.writeFileSync(path.join(out,`local/node-final.${stream}.log`),result[stream]??'',{flag:'wx'});
write('local/node-final.json',{started_at:started,finished_at:new Date().toISOString(),command:[process.execPath,...args],
 exit_code:result.status,error:result.error?String(result.error):null,
 inputs:tests.flatMap(file=>[ref(`scripts/qa/day122-closure/${file}.mjs`),ref(`scripts/qa/day122-closure/${file}.test.mjs`)]),
 logs:['stdout','stderr'].map(stream=>ref(`${rel}/local/node-final.${stream}.log`))});
assert.equal(result.status,0,result.stderr);assert.match(result.stdout,/tests\s+104/);assert.match(result.stdout,/fail\s+0/);
// Guards must refuse native/build dispatch before any setup when authority is absent.
const boundary=[];
if(!fs.existsSync(path.join(out,'native-authority.json')))for(const [script,args,variable] of [
 ['isolated-build.mjs',['prepare'],'D122_BUILD_TRANCHE'],
 ['native-journey.mjs',['TB-HOME-PET','360','800'],'D122_NATIVE_TRANCHE'],
]) {
 const value=spawnSync(process.execPath,[`scripts/qa/day122-closure/${script}`,...args],
  {cwd:ROOT,encoding:'utf8',timeout:10000,windowsHide:true,env:{...process.env,[variable]:'r9'}});
 write(`local/${script}-authority-denied.json`,{at:new Date().toISOString(),exit_code:value.status,
  stdout:value.stdout,stderr:value.stderr,expected:'Fail before APK,ADB or emulator setup; missing explicit native-authority.json'});
 assert.equal(value.status,1);assert(value.stderr.includes('native-authority.json'));
 boundary.push(ref(`${rel}/local/${script}-authority-denied.json`));
}
const files=['mobile/integration_test/day122_closure_stages.dart','mobile/integration_test/day122_closure_checkpoint.dart',
 'mobile/integration_test/day122_closure_journey_native_test.dart','mobile/test/qa/day122_closure_stage_test.dart',
 'scripts/qa/day122-closure/frame-contract.mjs','scripts/qa/day122-closure/frame-contract.test.mjs',
 'scripts/qa/day122-closure/native-journey.mjs','scripts/qa/day122-closure/isolated-build.mjs','scripts/qa/day122-closure/DeviceCanary.ps1'];
write('local-verification.json',{at:new Date().toISOString(),decision:'PASS_LOCAL_INSTRUMENTATION_ONLY',
 protected_source:{files:852,fingerprint:fingerprint(source),unchanged:true},historical_manifests:contract.historical_manifests,
 flutter_pass:36,node_pass:104,analyze:'PASS_7_QA_FILES',actual_local_stage_callbacks:41,
 regression:{red:red.pin,green:green.pin,scope:'Stale route padding accepted by old guard; not proof of production defect fix'},
 first_command_failure:ref(`${rel}/local/route-padding-red.json`),inputs:files.map(ref),
 evidence:[focused.pin,analyze.pin,ref(`${rel}/local/node-final.json`),...boundary],
 native_authority:fs.existsSync(path.join(out,'native-authority.json'))?'SEPARATE_FILE':'PENDING',
 new_native_executions:0,new_builds:0,new_boots:0,model_api_calls:0,
 remaining:['Engine raster callback and route/control geometry need real Android canary',
 'R8 settings restore remains unproven; no historical cleanup relabel',
 'Full Day122 responsive/TalkBack/system/diagnostics acceptance still incomplete'],
 acceptance:'BLOCKED',cleanup:'NO_NEW_DEVICE_MUTATION',day123:'NOT_STARTED'});
console.log(JSON.stringify({flutter:36,node:104,source852:'UNCHANGED',native:'NOT_RUN',acceptance:'BLOCKED'}));
