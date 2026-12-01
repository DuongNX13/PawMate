import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {ids} from './acceptance.mjs';

const runId=process.argv[2];
if(!/^closure-\d{8}-\d{4}-r3$/.test(runId))throw Error('Invalid run ID');
const root=resolve(import.meta.dirname,'../../..');
const run=join(root,'output-evidence/ui-v033-v034-runtime/day-103/android-emulator',runId);
const target=join(run,'partial-manifest.json');
if(!existsSync(run)||existsSync(target))throw Error('Missing run or manifest already frozen');
const build=JSON.parse(readFileSync(join(run,'final-builds.json'),'utf8'));
const budget=JSON.parse(readFileSync(join(run,'input-budget.json'),'utf8'));
const cleanup=JSON.parse(readFileSync(join(run,'final-device-cleanup.json'),'utf8'));
if(cleanup.status!=='PASS')throw Error('Device cleanup not proven');
const hash=b=>createHash('sha256').update(b).digest('hex');
function artifact(kind,path){
 const full=join(run,path),bytes=readFileSync(full);
 if(!statSync(full).isFile()||bytes.length===0)throw Error(`Missing/empty ${path}`);
 return {kind,path,bytes:bytes.length,sha256:hash(bytes)};
}
const now=new Date().toISOString();
const contexts=join(run,'case-contexts');mkdirSync(contexts,{recursive:true});
const observed={
 'AER-01':{verdict:'PASS',actual:'Immutable APK source and installed hashes match; cold-launch reached stable onboarding UI; captured log has zero FATAL EXCEPTION, ANR in, E/flutter or PlatformException.',command:'Invoke-Day103ArtifactSmoke.ps1; Invoke-Day103DeviceStep.ps1 Capture',evidence:[['diagnostic','AER-01/provenance.json'],['screenshot','AER-01-observed/screen.png'],['after_tree','AER-01-observed/screen.xml'],['logcat','AER-01-observed/logcat.txt']],finished:'2026-09-14T11:36:55.4187452+07:00'},
 'AER-02':{verdict:'BLOCKED',actual:'GPS request reached acquiringPosition, emulator geo fix returned OK, but no picker GPS result within observed window. UI automation/screencap subsequently stalled and adb pull failed I/O; product versus emulator failure unresolved. First failures retained in AER-02-c3 and c4.',command:'Invoke-Day103GpsCase.ps1 -Attempt c4',evidence:[['diagnostic','AER-02-c4/result.json'],['logcat','AER-02-c4/logcat.txt'],['location','AER-02-c4/location.txt'],['before_tree','AER-02-c4/before-gps.xml'],['after_tree','AER-02-c4/after-gps.xml']],finished:'2026-09-14T11:29:34.5926021+07:00'},
 'AER-TB-02':{verdict:'REVIEW_REQUIRED',actual:'Independent 16-action focus-order run met machine oracles; video/frame and action correspondence not fully human reviewed.',command:'Invoke-Day103GestureCanary.ps1 -Case tb02-focus-order',base:'tb02-focus-order',last:16},
 'AER-TB-03':{verdict:'REVIEW_REQUIRED',actual:'Independent 16-action run observed Confirm disabled and no unnamed actionable button/EditText; video/action review remains incomplete.',command:'Invoke-Day103GestureCanary.ps1 -Case tb03-confirm-disabled',base:'tb03-confirm-disabled',last:16},
 'AER-TB-06':{verdict:'REVIEW_REQUIRED',actual:'Independent 17-action run closed picker via TalkBack double-tap Hủy; focus returned to launcher opener and RESULT NONE. Video/action review remains incomplete.',command:'Invoke-Day103GestureCanary.ps1 -Case tb06-cancel',base:'tb06-cancel',last:17}
};
for(const value of Object.values(observed))if(value.base){
 const b=value.base,n=value.last;
 value.finished=JSON.parse(readFileSync(join(run,b,'result.json'),'utf8')).finished_at;
 value.evidence=[['video',`${b}-video/video.mkv`],['focus_events',`${b}-observer/device/screen.xml.events.jsonl`],['before_tree',`${b}/${b}-action-1.before.xml`],['after_tree',`${b}/${b}-action-${n}.after.xml`],['action_trace',`${b}/action-trace.json`],['diagnostic',`${b}/result.json`]];
}
const cases=ids.map(id=>{
 const o=observed[id],role=id==='AER-01'?'immutable':'qa';
 const started=o?.base?new Date(statSync(join(run,o.base,'action-trace.json')).birthtimeMs).toISOString():o?.finished?budget.started_at:now;
 const c={id,run_id:runId,serial:'emulator-5556',api:35,build_role:role,
  source_sha256:build.source_sha256.toLowerCase(),apk_sha256:(role==='immutable'?build.immutable_apk_sha256:build.qa_apk_sha256).toLowerCase(),
  precondition:id==='AER-07'?'Continuation of AER-06 required; not executed':'Independent declared state required; not inherited as acceptance proof.',
  command:o?.command??'NOT_RUN',expected:'Oracle in approved 120-minute Day103 Android plan.',
  actual:o?.actual??'Not run after bounded AER-02 failure and early closure for cleanup.',reviewer:'Codex; behavioral review pending for TalkBack',
  started_at:started,finished_at:o?.finished??now,verdict:o?.verdict??'NOT_RUN',exit_code:o?.verdict==='PASS'?0:o?-1:-1,
  collector_exit_code:o?.base?0:-1,service_bound_before:!!o?.base,service_bound_after:!!o?.base,touch_exploration:!!o?.base,
  input_method:id.startsWith('AER-TB-')?'automated_native_gesture':'adb_setup_or_system_ui',driver_sha256:build.driver_sha256.toLowerCase(),
  video_review:o?.base?'REVIEW_REQUIRED':'NOT_RUN',action_review:o?.base?'REVIEW_REQUIRED':'NOT_RUN',
  evidence:o?.evidence?.map(([kind,path])=>artifact(kind,path))??[]};
 const ctx={run_id:runId,case_id:id,serial:c.serial,api:c.api,build_role:c.build_role,source_sha256:c.source_sha256,
  apk_sha256:c.apk_sha256,command:c.command,started_at:c.started_at,finished_at:c.finished_at,exit_code:c.exit_code};
 const path=`case-contexts/${id}.json`;writeFileSync(join(run,path),JSON.stringify(ctx,null,2)+'\n');c.evidence.push(artifact('case_context',path));
 return c;
});
const counts=Object.fromEntries(['PASS','BLOCKED','REVIEW_REQUIRED','NOT_RUN'].map(v=>[v,cases.filter(c=>c.verdict===v).length]));
const manifest={schema:'pawmate.day103.android.partial.v1',run_id:runId,serial:'emulator-5556',api:35,
 deadline:budget.deadline,status:'BLOCKED',driver_sha256:build.driver_sha256.toLowerCase(),
 builds:{qa:{source_sha256:build.source_sha256.toLowerCase(),apk_sha256:build.qa_apk_sha256.toLowerCase()},
 immutable:{apk_sha256:build.immutable_apk_sha256.toLowerCase()}},cases,summary:{total:15,...counts,day104:'NOT_STARTED'}};
writeFileSync(target,JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({manifest:target,summary:manifest.summary,status:manifest.status}));
