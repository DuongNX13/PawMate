import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {ids} from './acceptance.mjs';

const runId='closure-20260916-1245-r3';
const root=resolve(import.meta.dirname,'../../..');
const run=join(root,'output-evidence/ui-v033-v034-runtime/day-103/android-emulator',runId);
const target=join(run,'partial-manifest-c2.json');
if(existsSync(target))throw new Error('preserve partial manifest');
const build=JSON.parse(readFileSync(join(run,'final-builds.json'),'utf8'));
const immutable='e69c72eb2aaa7c36c5d32740d32ab041d1fab40c38e2f0b0c6ea83aa1063c3ad';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function artifact(kind,path){const full=join(run,path),bytes=readFileSync(full);if(!statSync(full).isFile()||!bytes.length)throw new Error(`missing ${path}`);return {kind,path,bytes:bytes.length,sha256:hash(bytes)};}
const observed={
 'AER-01':{verdict:'BLOCKED',actual:'Immutable source and installed hashes matched and the process stayed alive, but the captured cold-launch frame was black rather than a stable app UI.',command:'Invoke-Day103ImmutableApkSmoke.ps1 -Attempt c2',evidence:[['diagnostic','AER-01-c2/result.json'],['screenshot','AER-01-c2/cold-launch.png'],['logcat','AER-01-c2/logcat.txt'],['commands','AER-01-c2/commands.json']]},
 'AER-02':{verdict:'BLOCKED',actual:'Both adb console geo fix and EmulatorController/setGps accepted the public fixture; getGps returned it, but Android LocationManager retained 37.421998,-122.084000 and no app GPS result was emitted.',command:'grpc-gps.mjs plus Android device oracle',evidence:[['diagnostic','grpc-gps-canary2.json'],['logcat','AER-03a/logcat.txt'],['location','AER-03a/location.txt']]},
 'AER-03a':{verdict:'BLOCKED',actual:'Android Permission Controller granted foreground location and the app entered acquiringPosition; device GPS did not deliver the injected fixture to the app.',command:'Invoke-Day103AndroidAcceptanceCase.ps1 -CaseId AER-03a',evidence:[['diagnostic','AER-03a/result.json'],['before_tree','AER-03a/permission.xml'],['logcat','AER-03a/logcat.txt'],['location','AER-03a/location.txt']]},
 'AER-04':{verdict:'REVIEW_REQUIRED',actual:'Deny error was observed, clean manual values were applied, and launcher returned CONFIRMED 10.776900,106.700900. Media review artifact is incomplete.',command:'Invoke-Day103AndroidAcceptanceCase.ps1 -CaseId AER-04 -Attempt c3',base:'AER-04-c3',evidence:[['diagnostic','AER-04-c3/result.json'],['after_tree','AER-04-c3/launcher-result.xml'],['before_tree','AER-04-c3/denied-error.xml'],['logcat','AER-04-c3/logcat.txt']]},
 'AER-05':{verdict:'REVIEW_REQUIRED',actual:'Two-denial denied-forever flow and clean manual fallback reached the confirmed launcher result; media review artifact is incomplete.',command:'Invoke-Day103AndroidAcceptanceCase.ps1 -CaseId AER-05',base:'AER-05',evidence:[['diagnostic','AER-05/result.json'],['after_tree','AER-05/launcher-result.xml'],['logcat','AER-05/logcat.txt'],['package','AER-05/package.txt']]},
 'AER-06':{verdict:'REVIEW_REQUIRED',actual:'Location service disabled error and clean manual fallback reached the confirmed launcher result; media review artifact is incomplete.',command:'Invoke-Day103AndroidAcceptanceCase.ps1 -CaseId AER-06 -Attempt c2',base:'AER-06-c2',evidence:[['diagnostic','AER-06-c2/result.json'],['after_tree','AER-06-c2/launcher-result.xml'],['logcat','AER-06-c2/logcat.txt'],['location','AER-06-c2/location.txt']]},
 'AER-08':{verdict:'BLOCKED',actual:'Real network-off fallback and manual completion were observed, and network was re-enabled, but tile recovery was not proven within the same case.',command:'Invoke-Day103AndroidAcceptanceCase.ps1 -CaseId AER-08',base:'AER-08',evidence:[['diagnostic','AER-08/result.json'],['after_tree','AER-08/launcher-result.xml'],['logcat','AER-08/logcat.txt'],['commands','AER-08/commands.json']]},
 'AER-TB-05':{verdict:'BLOCKED',actual:'Real TalkBack, collector and gRPC touch were active. The latest bounded journey stopped after privacy focus navigation landed on map attribution; a complete 34-action journey was not obtained.',command:'Invoke-Day103GestureCanary.ps1 -Case TB05-final-c6',base:'TB05-final-c6',evidence:[['video','TB05-final-c6-video/video.mkv'],['focus_events','TB05-final-c6-observer/device/screen.xml.events.jsonl'],['before_tree','TB05-final-c6/TB05-final-c6-action-1.before.xml'],['after_tree','TB05-final-c6/TB05-final-c6-action-3.after.xml'],['action_trace','TB05-final-c6/action-trace.json'],['diagnostic','TB05-final-c6/result.json']]}
};
const contexts=join(run,'case-contexts-c2');mkdirSync(contexts,{recursive:true});
const now=new Date().toISOString();
const cases=ids.map(id=>{
 const o=observed[id];const role=id==='AER-01'?'immutable':'qa';const source=build.source_sha256.toLowerCase();const apk=(role==='immutable'?immutable:build.qa_apk_sha256.toLowerCase());
 let started=now,finished=now;if(o?.base){const result=JSON.parse(readFileSync(join(run,o.base,'result.json'),'utf8'));finished=result.finished_at??now;started=result.started_at??new Date(statSync(join(run,o.base,'result.json')).birthtimeMs).toISOString();}
 else if(o){const first=o.evidence.find(([,p])=>p.endsWith('result.json'));if(first){const result=JSON.parse(readFileSync(join(run,first[1]),'utf8'));started=result.started_at??now;finished=result.finished_at??now;}}
 const verdict=o?.verdict??'NOT_RUN';const exitCode=['PASS','REVIEW_REQUIRED'].includes(verdict)?0:-1;
 const c={id,run_id:runId,serial:'emulator-5556',api:35,build_role:role,source_sha256:source,apk_sha256:apk,precondition:id==='AER-07'?'Must continue AER-06 without clear/reinstall.':'Declared independent state required.',command:o?.command??'NOT_RUN',expected:'Oracle in approved Day103 Android revalidation plan.',actual:o?.actual??'Not run before bounded closure.',reviewer:'Codex; incomplete items are not accepted as PASS',started_at:started,finished_at:finished,verdict,exit_code:exitCode,collector_exit_code:id==='AER-TB-05'?0:-1,service_bound_before:id==='AER-TB-05',service_bound_after:id==='AER-TB-05',touch_exploration:id==='AER-TB-05',input_method:id.startsWith('AER-TB-')?'automated_emulator_grpc_touch':'adb_setup_or_system_ui',driver_sha256:build.driver_sha256.toLowerCase(),video_review:'NOT_PASS',action_review:'NOT_PASS',evidence:o?.evidence.map(([kind,path])=>artifact(kind,path))??[]};
 const context={run_id:runId,case_id:id,serial:c.serial,api:c.api,build_role:role,source_sha256:source,apk_sha256:apk,command:c.command,started_at:started,finished_at:finished,exit_code:exitCode};
 const contextPath=`case-contexts-c2/${id}.json`;writeFileSync(join(run,contextPath),JSON.stringify(context,null,2)+'\n');c.evidence.push(artifact('case_context',contextPath));return c;
});
const summary={total:15,PASS:cases.filter(c=>c.verdict==='PASS').length,BLOCKED:cases.filter(c=>c.verdict==='BLOCKED').length,REVIEW_REQUIRED:cases.filter(c=>c.verdict==='REVIEW_REQUIRED').length,NOT_RUN:cases.filter(c=>c.verdict==='NOT_RUN').length,day104:'NOT_STARTED'};
const manifest={schema:'pawmate.day103.android.partial.v1',run_id:runId,serial:'emulator-5556',api:35,status:'BLOCKED',driver_sha256:build.driver_sha256.toLowerCase(),builds:{qa:{source_sha256:build.source_sha256.toLowerCase(),apk_sha256:build.qa_apk_sha256.toLowerCase()},immutable:{apk_sha256:immutable}},cases,summary};
writeFileSync(target,JSON.stringify(manifest,null,2)+'\n');console.log(JSON.stringify({target,summary,status:'BLOCKED'}));
