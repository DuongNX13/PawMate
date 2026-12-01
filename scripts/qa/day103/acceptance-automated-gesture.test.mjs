import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {validate,ids} from './acceptance.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex');
for(const inputMethod of ['automated_native_gesture','automated_emulator_grpc_touch'])test(`${inputMethod} requires frozen driver, correlated focus and behavioral outcome`,()=>{
 const root=mkdtempSync(join(tmpdir(),'d103-auto-'));
 try{
  const add=(kind,path,bytes)=>{writeFileSync(join(root,path),bytes);return {kind,path,bytes:bytes.length,sha256:sha(bytes)}};
  const mkv=join(root,'v.mkv');assert.equal(spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=black:s=32x32:r=2','-t','1','-c:v','libx264',mkv],{timeout:20000}).status,0);
  const video=add('video','video.mkv',readFileSync(mkv));
  const xml=Buffer.from('<?xml version="1.0"?><hierarchy><node text="Fixture"/></hierarchy>');
  const before=add('before_tree','before.xml',xml),after=add('after_tree','after.xml',xml);
  const events=add('focus_events','events.jsonl',Buffer.from('{"type":"TYPE_VIEW_ACCESSIBILITY_FOCUSED","package":"com.pawmate.pawmate_mobile","label":"B","uptime_ms":25}\n'));
  const driverRaw=Buffer.from(JSON.stringify({input_method:inputMethod,exit_code:0,recipe:{id:'a1'}}));
  writeFileSync(join(root,'driver.json'),driverRaw);
  const scrollDriverRaw=Buffer.from(JSON.stringify({input_method:inputMethod,exit_code:0,recipe:{id:'a2'}}));
  writeFileSync(join(root,'scroll-driver.json'),scrollDriverRaw);
  const scrollBefore=Buffer.from('<?xml version="1.0"?><hierarchy><node text="Before"/></hierarchy>');
  const scrollAfter=Buffer.from('<?xml version="1.0"?><hierarchy><node text="After"/></hierarchy>');
  writeFileSync(join(root,'scroll-before.xml'),scrollBefore);writeFileSync(join(root,'scroll-after.xml'),scrollAfter);
  const traceBytes=Buffer.from(JSON.stringify([
   {action_id:'a1',gesture:'swipe',before_uptime_ms:10,dispatch_finished_uptime_ms:20,after_uptime_ms:30,target:{label:'A'},outcome:{label:'B',package:'com.pawmate.pawmate_mobile',enabled:'true'},driver_evidence:{path:'driver.json',bytes:driverRaw.length,sha256:sha(driverRaw)}},
   {action_id:'a2',gesture:'scroll',before_uptime_ms:40,dispatch_finished_uptime_ms:50,after_uptime_ms:60,before_tree:'scroll-before.xml',after_tree:'scroll-after.xml',target:{label:'B'},outcome:{label:'C',package:'com.pawmate.pawmate_mobile',enabled:'true'},driver_evidence:{path:'scroll-driver.json',bytes:scrollDriverRaw.length,sha256:sha(scrollDriverRaw)}}
  ]));
  const trace=add('action_trace','trace.json',traceBytes);
  const source='a'.repeat(64),qa='b'.repeat(64),immutable='e69c72eb2aaa7c36c5d32740d32ab041d1fab40c38e2f0b0c6ea83aa1063c3ad',driver='c'.repeat(64);
  const manifest={run_id:'fixture',serial:'emulator-5556',api:35,driver_sha256:driver,builds:{qa:{source_sha256:source,apk_sha256:qa},immutable:{apk_sha256:immutable}},cases:ids.map(id=>{
   const c={id,run_id:'fixture',serial:'emulator-5556',api:35,build_role:id==='AER-01'?'immutable':'qa',source_sha256:source,apk_sha256:id==='AER-01'?immutable:qa,precondition:'x',command:'x',expected:'x',actual:'x',reviewer:'fixture',started_at:'2026-09-11T01:00:00Z',finished_at:'2026-09-11T01:01:00Z',verdict:'PASS',exit_code:0,collector_exit_code:0,service_bound_before:true,service_bound_after:true,touch_exploration:true,input_method:inputMethod,driver_sha256:driver,video_review:'PASS',action_review:'PASS'};
   const context=add('case_context',`${id}.json`,Buffer.from(JSON.stringify({run_id:c.run_id,case_id:id,serial:c.serial,api:c.api,build_role:c.build_role,source_sha256:c.source_sha256,apk_sha256:c.apk_sha256,command:c.command,started_at:c.started_at,finished_at:c.finished_at,exit_code:0})));
   c.evidence=[video,before,after,events,trace,context];return c;
  })};
  assert.equal(validate(manifest,root).status,'PASS');
  writeFileSync(join(root,'scroll-after.xml'),scrollBefore);
  assert.equal(validate(manifest,root).status,'FAIL','scroll without an observable state change was accepted');
  writeFileSync(join(root,'scroll-after.xml'),scrollAfter);
  assert.equal(validate(manifest,root).status,'PASS');
  for(const mutate of [m=>m.cases[9].driver_sha256='d'.repeat(64),m=>{const e=Buffer.from('{"type":"TYPE_VIEW_ACCESSIBILITY_FOCUSED","package":"com.pawmate.pawmate_mobile","label":"wrong","uptime_ms":25}\n');writeFileSync(join(root,'events.jsonl'),e);m.cases.forEach(c=>{const a=c.evidence.find(x=>x.kind==='focus_events');a.bytes=e.length;a.sha256=sha(e)})},m=>{m.cases[9].input_method=inputMethod==='automated_native_gesture'?'automated_emulator_grpc_touch':'automated_native_gesture'},m=>{m.cases[9].video_review='REVIEW_REQUIRED'}]){
   const changed=structuredClone(manifest);mutate(changed);assert.equal(validate(changed,root).status,'FAIL');
  }
 }finally{rmSync(root,{recursive:true,force:true});}
});
