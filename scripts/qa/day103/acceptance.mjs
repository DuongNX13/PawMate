import {readFileSync, statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve, relative, isAbsolute} from 'node:path';
import {spawnSync} from 'node:child_process';
export const ids=['AER-01','AER-02','AER-03a','AER-03b','AER-04','AER-05','AER-06','AER-07','AER-08',...Array.from({length:6},(_,i)=>`AER-TB-0${i+1}`)];
// Evidence checks are necessary, not a substitute for per-case behavioral review.
export function inspectTypedArtifact(kind,bytes,path,run=spawnSync){
 if(kind==='video'){
  const mkv=bytes.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3]));
  const mp4=bytes.subarray(4,8).toString()==='ftyp';
  if(!mkv&&!mp4)throw Error('not a video container');
  const decoded=run('ffmpeg',['-v','error','-i',path,'-map','0:v:0','-f','null','-'],{timeout:20000,windowsHide:true,encoding:'utf8'});
  // Android screenrecord can emit non-monotonic-DTS warnings after raw H264
  // remux. A warning alone is not a decode failure: require exit 0 and frames.
  if(decoded.error||decoded.status!==0)throw Error('video decode failed');
  const probe=run('ffprobe',['-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=nb_read_frames,width,height','-of','json',path],{timeout:20000,windowsHide:true,encoding:'utf8'});
  if(probe.error||probe.status!==0)throw Error('video probe failed');
  const stream=JSON.parse(probe.stdout).streams?.[0];
  if(!(Number(stream?.nb_read_frames)>0&&stream.width>0&&stream.height>0))throw Error('video has no decoded frames');
 }else if(['before_tree','after_tree'].includes(kind)){
  // PowerShell's redirected Console input sees UTF-8 text, not the original
  // byte stream. Strip the optional UTF-8 BOM before handing it to the parser;
  // otherwise a valid collector hierarchy is rejected only because Set-Content
  // emitted EF BB BF.
  const xmlText=bytes.toString('utf8').replace(/^\uFEFF/, '');
  if(!xmlText.trimStart().startsWith('<?xml'))throw Error('not XML hierarchy');
  const parsed=run('pwsh',['-NoProfile','-NonInteractive','-Command','$ErrorActionPreference="Stop"; [xml]$x=[Console]::In.ReadToEnd(); if($x.DocumentElement.Name -ne "hierarchy" -or $x.SelectNodes("/hierarchy/node/descendant-or-self::node").Count -eq 0){exit 2}'],{input:xmlText,timeout:10000,windowsHide:true,encoding:'utf8'});
  if(parsed.error||parsed.status!==0)throw Error('invalid XML hierarchy');
 }
}
export function validate(manifest, root, read=readFileSync, stat=statSync){
 const errors=[];const cases=manifest?.cases;
 const typedCache=new Set();
 const sha=value=>typeof value==='string'&&/^[a-f\d]{64}$/i.test(value);
 const immutable='e69c72eb2aaa7c36c5d32740d32ab041d1fab40c38e2f0b0c6ea83aa1063c3ad';
 if(typeof manifest?.run_id!=='string'||!manifest.run_id.trim())errors.push('Missing run_id');
 if(!/^emulator-\d+$/.test(manifest?.serial??'')||![35,36].includes(manifest?.api))errors.push('Invalid device identity');
 if(!sha(manifest?.builds?.qa?.source_sha256)||!sha(manifest?.builds?.qa?.apk_sha256))errors.push('Missing frozen QA build identity');
 if(manifest?.builds?.immutable?.apk_sha256!==immutable)errors.push('Wrong immutable APK identity');
 if(!Array.isArray(cases))return {status:'FAIL',errors:['cases must be an array']};
 if(cases.length!==ids.length)errors.push('Exactly 15 cases required');
 const seen=new Set();
 for(const c of cases){
  const id=c?.id;
  if(!ids.includes(id)||seen.has(id))errors.push(`Unexpected/duplicate ID: ${id}`);
  seen.add(id);
  const role=id==='AER-01'?'immutable':'qa';
  if(c?.build_role!==role)errors.push(`${id}: wrong build_role`);
  if(c?.run_id!==manifest.run_id)errors.push(`${id}: wrong run_id`);
  if(c?.serial!==manifest.serial||c?.api!==manifest.api)errors.push(`${id}: wrong device identity`);
  if(c?.apk_sha256!==manifest.builds?.[role]?.apk_sha256)errors.push(`${id}: APK not frozen build`);
  if(role==='qa'&&c?.source_sha256!==manifest.builds?.qa?.source_sha256)errors.push(`${id}: source not frozen build`);
  for(const key of ['precondition','command','expected','actual','reviewer','source_sha256','apk_sha256','started_at','finished_at']){
   if(typeof c?.[key]!=='string'||!c[key].trim())errors.push(`${id}: missing ${key}`);
  }
  for(const key of ['source_sha256','apk_sha256'])if(!/^[a-f\d]{64}$/i.test(c?.[key]??''))errors.push(`${id}: invalid ${key}`);
  if(!Number.isFinite(Date.parse(c.started_at))||!Number.isFinite(Date.parse(c.finished_at))||Date.parse(c.finished_at)<Date.parse(c.started_at))errors.push(`${id}: invalid time interval`);
  if(c.verdict!=='PASS'||c.exit_code!==0)errors.push(`${id}: not PASS/exit0`);
  const artifacts=Array.isArray(c.evidence)?c.evidence:[];
  const contexts=[];
  if(!artifacts.length)errors.push(`${id}: no evidence`);
  for(const a of artifacts){
   try{
    if(typeof a.path!=='string'||isAbsolute(a.path))throw Error('relative path required');
    const path=resolve(root,a.path),rel=relative(resolve(root),path);
    if(rel==='..'||rel.startsWith('..\\')||rel.startsWith('../')||isAbsolute(rel))throw Error('outside evidence root');
    const bytes=read(path),info=stat(path);
    if(!info.isFile()||info.size===0||info.size!==a.bytes)throw Error('byte count mismatch/empty');
    if(createHash('sha256').update(bytes).digest('hex')!==String(a.sha256).toLowerCase())throw Error('hash mismatch');
    // Cache decoding only after rechecking actual bytes and hashes; no stale
    // result can bypass the integrity check above.
    const cacheKey=`${a.kind}:${path}:${a.sha256}`;
    if(!typedCache.has(cacheKey)){inspectTypedArtifact(a.kind,bytes,path);typedCache.add(cacheKey);}
    if(a.kind==='case_context')contexts.push(JSON.parse(bytes.toString('utf8')));
   }catch(e){errors.push(`${id}: artifact ${a.path}: ${e.message}`);}
  }
  if(contexts.length!==1)errors.push(`${id}: exactly one valid case_context required`);
  else {
   const context=contexts[0];
   for(const [key,value] of Object.entries({run_id:c.run_id,case_id:id,serial:c.serial,api:c.api,
    build_role:c.build_role,source_sha256:c.source_sha256,apk_sha256:c.apk_sha256,
    command:c.command,started_at:c.started_at,finished_at:c.finished_at,exit_code:c.exit_code})){
    if(context?.[key]!==value)errors.push(`${id}: case_context ${key} mismatch`);
   }
  }
  if(String(id).startsWith('AER-TB-')){
   for(const kind of ['video','focus_events','before_tree','after_tree','action_trace'])if(!artifacts.some(a=>a.kind===kind))errors.push(`${id}: missing ${kind}`);
   if(c.collector_exit_code!==0||c.service_bound_before!==true||c.service_bound_after!==true||c.touch_exploration!==true)errors.push(`${id}: collector/service not proven`);
   if(!['human_native_emulator','automated_native_gesture','automated_emulator_grpc_touch'].includes(c.input_method))errors.push(`${id}: input method outside approved contract`);
   const focus=artifacts.find(a=>a.kind==='focus_events');
   if(focus){try{
    const events=read(resolve(root,focus.path),'utf8').toString().trim().split(/\r?\n/).map(line=>JSON.parse(line));
    if(!events.some(e=>e.type==='TYPE_VIEW_ACCESSIBILITY_FOCUSED'&&e.package==='com.pawmate.pawmate_mobile'))errors.push(`${id}: no PawMate accessibility focus event`);
   }catch{errors.push(`${id}: unreadable focus events`);}}
   if(c.video_review!=='PASS'||c.action_review!=='PASS')errors.push(`${id}: video/action not reviewed PASS`);
   if(['automated_native_gesture','automated_emulator_grpc_touch'].includes(c.input_method)){
    if(!sha(manifest?.driver_sha256)||c.driver_sha256!==manifest.driver_sha256)errors.push(`${id}: driver hash not frozen`);
    const traceArtifact=artifacts.find(a=>a.kind==='action_trace');
    if(traceArtifact)try{
     const trace=JSON.parse(read(resolve(root,traceArtifact.path),'utf8').toString());
     if(!Array.isArray(trace)||trace.length===0)throw Error('empty action trace');
     const events=focus?read(resolve(root,focus.path),'utf8').toString().trim().split(/\r?\n/).filter(Boolean).map(line=>JSON.parse(line)):[];
     for(const action of trace){
      if(!action?.action_id||!['tap','double-tap','swipe','scroll','back'].includes(action?.gesture))throw Error('invalid action identity');
      if(!(Number.isFinite(action.before_uptime_ms)&&Number.isFinite(action.dispatch_finished_uptime_ms)&&Number.isFinite(action.after_uptime_ms)&&action.before_uptime_ms<action.after_uptime_ms))throw Error(`${action.action_id}: invalid clocks`);
      const d=action.driver_evidence;if(!d?.path||isAbsolute(d.path))throw Error(`${action.action_id}: missing driver evidence`);
      const dp=resolve(root,d.path),db=read(dp),ds=stat(dp);if(!ds.isFile()||ds.size!==d.bytes||createHash('sha256').update(db).digest('hex')!==String(d.sha256).toLowerCase())throw Error(`${action.action_id}: driver evidence integrity`);
      const raw=JSON.parse(db.toString('utf8'));if(raw.input_method!==c.input_method||raw.exit_code!==0||raw.recipe?.id!==action.action_id)throw Error(`${action.action_id}: driver evidence mismatch`);
      if(action.gesture==='swipe'&&!events.some(e=>e.type==='TYPE_VIEW_ACCESSIBILITY_FOCUSED'&&e.package===action.outcome?.package&&String(e.source?.label??e.label??'').normalize('NFC')===String(action.outcome?.label??'').normalize('NFC')&&Number(e.event_time??e.uptime_ms)>action.dispatch_finished_uptime_ms&&Number(e.event_time??e.uptime_ms)<=action.after_uptime_ms))throw Error(`${action.action_id}: no correlated focus event`);
      if(action.gesture==='scroll'){
       if(!(action.target?.label&&action.outcome?.label&&action.outcome?.package))throw Error(`${action.action_id}: no scroll outcome`);
       const treePath=relativePath=>{
        if(typeof relativePath!=='string'||isAbsolute(relativePath))throw Error(`${action.action_id}: invalid scroll tree path`);
        const absolute=resolve(root,relativePath),rel=relative(resolve(root),absolute);
        if(rel==='..'||rel.startsWith('..\\')||rel.startsWith('../')||isAbsolute(rel))throw Error(`${action.action_id}: scroll tree outside evidence root`);
        return absolute;
       };
       const beforeBytes=read(treePath(action.before_tree)),afterBytes=read(treePath(action.after_tree));
       if(beforeBytes.equals(afterBytes))throw Error(`${action.action_id}: no observable scroll state change`);
      }
      if(action.gesture==='double-tap'&&!(action.target?.label&&action.outcome?.label&&action.outcome?.enabled==='true'))throw Error(`${action.action_id}: no behavioral outcome`);
     }
    }catch(e){errors.push(`${id}: action trace: ${e.message}`);}
   }
  }
 }
 for(const id of ids)if(!seen.has(id))errors.push(`Missing case ${id}`);
 return {status:errors.length?'FAIL':'PASS',errors};
}
