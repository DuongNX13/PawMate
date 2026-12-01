// Seal local evidence only; deliberately cannot dispatch a device or claim PASS.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {validateFrameContext} from './frame-contract.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261021-frame-identity',out=path.join(ROOT,rel);
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
assert(!fs.existsSync(path.join(out,'manifest.json')),'No reopening sealed evidence');
assert(!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')),'Flutter writer active');
const contract=read(`${rel}/contract.json`);
for(const pin of contract.historical_manifests)assert.deepEqual(ref(pin.path),pin);
const receipts={};
for(const [mode,exit,signal] of [['red',64,'Could not find a command'],['red-corrected',1,'Actual: <43>'],
 ['green',0,'All tests passed!'],['focused',0,'+37: All tests passed!'],['analyze',0,'No issues found!'],['node',0,'tests 108']]){
 const receipt=read(`${rel}/${mode}.json`);assert.equal(receipt.exit_code,exit);assert.equal(receipt.native_dispatched,false);
 for(const pin of receipt.logs)assert.deepEqual(ref(pin.path),pin);
 const log=receipt.logs.map(pin=>fs.readFileSync(path.join(ROOT,pin.path),'utf8')).join('\n');
 assert(log.includes(signal),`Missing oracle ${mode}`);
 if(['green','focused','analyze','node'].includes(mode))receipt.inputs.forEach(pin=>assert.deepEqual(ref(pin.path),pin));
 receipts[mode]=ref(`${rel}/${mode}.json`);
}
const sdkFiles=[
 ['engine/src/flutter/shell/common/vsync_waiter.cc',130,145],
 ['engine/src/flutter/shell/common/animator.cc',61,119],
 ['engine/src/flutter/lib/ui/window/platform_configuration.cc',415,453],
 ['packages/flutter/lib/src/scheduler/binding.dart',1138,1154],
 ['bin/cache/pkg/sky_engine/lib/ui/hooks.dart',312,321],
 ['bin/cache/pkg/sky_engine/lib/ui/window.dart',1098,1110],
];
const excerpts=sdkFiles.map(([file,start,end])=>{
 const absolute=`D:/flutter/${file}`,lines=fs.readFileSync(absolute,'utf8').split(/\r?\n/);
 return {absolute_path:absolute,pin:ref(absolute),start_line:start,end_line:end,
  lines:lines.slice(start-1,end).map((text,index)=>({line:start+index,text}))};
});
const version=JSON.parse(fs.readFileSync('D:/flutter/bin/cache/flutter.version.json','utf8'));
assert.equal(version.frameworkRevision,'db50e20168db8fee486b9abf32fc912de3bc5b6a');
assert.equal(fs.readFileSync('D:/flutter/bin/cache/engine.stamp','utf8').trim(),version.engineRevision);
assert(excerpts[1].lines.some(row=>row.text.includes('GetVsyncTargetTime()')));
const tracked=sdkFiles.map(([file])=>file).filter(file=>!file.startsWith('bin/cache/'));
const diff=spawnSync('git',['-C','D:/flutter','diff','--exit-code','--',...tracked],{encoding:'utf8',windowsHide:true,timeout:10000});
assert.equal(diff.status,0,diff.stderr);
write('sdk-source-proof.json',{at:new Date().toISOString(),version,excerpts,tracked_diff_exit:diff.status,
 official_docs:['https://api.flutter.dev/flutter/dart-ui/FrameData/frameNumber.html','https://api.flutter.dev/flutter/dart-ui/FrameTiming/frameNumber.html'],
 finding:'Engine passes presentation target, not VSync start, to onBeginFrame. Equality of frame keys replaces invalid timestamp comparison.',
 limitation:'R9 recorded no samples; not proof that timestamp mismatch was its sole runtime cause'});
const packet={stage:'second-pet-detail',physical:[1080,2400],
 view_metrics:{dpr:3,padding:[0,136,0,72],view_padding:[0,136,0,72],view_insets:[0,0,0,0]},
 route_media:{padding:[0,136/3,0,24],view_padding:[0,136/3,0,24],view_insets:[0,0,0,0],target_padding:[0,136/3,0,24],target_bounds:[0,0,360,800]},
 control_geometry:[{kind:'BackButton',bounds:[4,136/3+4,52,136/3+52]}],
 raster_fence:{source:'ENGINE_FRAME_TIMING',identity_method:'ENGINE_FRAME_NUMBER',requested_frame_number:42,frame_number:42,
  requested_presentation_us:1016667,requested_vsync_us:1016667,vsync_us:1000000,
  build_start_us:1001000,build_finish_us:1002000,raster_start_us:1003000,raster_finish_us:1004000}};
// Actual old validator from a pinned preimage, not a rewritten imitation.
const old=await import(pathToFileURL(path.join(out,'rollback/frame-contract.mjs')).href);
let oldFailure;try{old.validateFrameContext(packet,41);}catch(error){oldFailure=String(error);}
assert(oldFailure?.includes('Stale raster frame'));
const corrected=validateFrameContext(packet,41);assert.equal(corrected.visual_acceptance,false);
write('host-counterexample.json',{scope:'SYNTHETIC_NOT_DEVICE',preimage:ref(`${rel}/rollback/frame-contract.mjs`),
 packet,old_failure:oldFailure,corrected,meaning:'Same completed frame rejected by old presentation-versus-vsync predicate; no wait increase'});
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const source=inventory().filter(pin=>baseline.source.some(oldPin=>oldPin.path===pin.path));
assert.equal(source.length,852);assert.equal(fingerprint(source),contract.source.fingerprint);
const inputs=[...contract.preimages.map(pin=>ref(pin.path)),
 ref('scripts/qa/day122-closure/frame-identity-local.mjs'),ref('scripts/qa/day122-closure/close-frame-identity-local.mjs'),
 ref('docs/qa/day122/DAY122_FRAME_IDENTITY_DIAGNOSIS_20261021.md')];
write('verification.json',{at:new Date().toISOString(),decision:'PASS_LOCAL_FIX_ONLY_NATIVE_UNPROVEN',
 protected_source:{files:852,fingerprint:fingerprint(source),unchanged:true},historical_manifests:contract.historical_manifests,
 inputs,receipts,flutter_focused_pass:37,node_pass:108,analyze:'PASS_3_QA_DART_FILES',
 coverage:{frame_contract:{line:100,branch:100,function:100},all_imported_node:{line:88.87,branch:93.53,function:77.78},scope:'Not whole app'},
 first_command_failure_retained:true,regression_red_exit:1,regression_green_exit:0,
 new_builds:0,new_boots:0,new_native_entries:0,model_api_calls:0,cleanup:'NO_DEVICE_MUTATION_SHARED_LOCK_ABSENT',
 acceptance:'BLOCKED',day123:'NOT_STARTED',remaining:['Native frame ID proof','Coordinator EOF failure','113 responsive / 7 genuine TalkBack / 5 system cases / diagnostics']});
function walk(directory){return fs.readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{
 const target=path.join(directory,entry.name);return entry.isDirectory()?walk(target):[ref(target)];
});}
const pins=walk(out);await new Promise(resolve=>setTimeout(resolve,200));
for(const pin of pins)assert.deepEqual(ref(pin.path),pin,'Active writer or artifact drift');
write('manifest.json',{at:new Date().toISOString(),scope:'LOCAL_DIAGNOSIS_NOT_ANDROID_ACCEPTANCE',artifacts:pins});
const manifest=ref(`${rel}/manifest.json`);read(`${rel}/manifest.json`).artifacts.forEach(pin=>assert.deepEqual(ref(pin.path),pin));
console.log(JSON.stringify({decision:'SEALED_LOCAL_FIX_ONLY',artifacts:pins.length,manifest,day122:'BLOCKED',day123:'NOT_STARTED'}));
