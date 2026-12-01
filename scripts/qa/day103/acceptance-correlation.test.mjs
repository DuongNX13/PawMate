import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {validate,ids} from './acceptance.mjs';

// Synthetic schema/association fixture, never device acceptance evidence.
test('valid typed fixture passes; mismatched artifact identity and build fail',()=>{
 const root=mkdtempSync(join(tmpdir(),'d103-correlation-'));
 try {
  const video=join(root,'synthetic.mkv');
  const made=spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=black:s=32x32:r=2','-t','1','-c:v','libx264',video],{windowsHide:true,timeout:20000});
  assert.equal(made.status,0);
  const add=(kind,path,bytes)=>{
   writeFileSync(join(root,path),bytes);
   return {kind,path,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
  };
  const media=add('video','fixture.mkv',readFileSync(video));
  const xml=Buffer.from('<?xml version="1.0"?><hierarchy><node text="Fixture"/></hierarchy>');
  const before=add('before_tree','before.xml',xml),after=add('after_tree','after.xml',xml);
  const focus=add('focus_events','events.jsonl',Buffer.from('{"type":"TYPE_VIEW_ACCESSIBILITY_FOCUSED","package":"com.pawmate.pawmate_mobile"}\n'));
  const trace=add('action_trace','trace.json',Buffer.from('[{"action_id":"human-1","gesture":"swipe"}]'));
  const source='a'.repeat(64),qa='b'.repeat(64),immutable='e69c72eb2aaa7c36c5d32740d32ab041d1fab40c38e2f0b0c6ea83aa1063c3ad';
  const manifest={run_id:'synthetic-test-only',serial:'emulator-5556',api:35,
   builds:{qa:{source_sha256:source,apk_sha256:qa},immutable:{apk_sha256:immutable}},
   cases:ids.map(id=>{
    const c={id,run_id:'synthetic-test-only',serial:'emulator-5556',api:35,
     build_role:id==='AER-01'?'immutable':'qa',source_sha256:source,apk_sha256:id==='AER-01'?immutable:qa,
     precondition:'synthetic',command:'fixture only',expected:'synthetic',actual:'synthetic',reviewer:'fixture-only',
     started_at:'2026-09-10T01:00:00Z',finished_at:'2026-09-10T01:01:00Z',verdict:'PASS',exit_code:0,
     collector_exit_code:0,service_bound_before:true,service_bound_after:true,touch_exploration:true,
     input_method:'human_native_emulator',video_review:'PASS',action_review:'PASS'};
    c.evidence=[media,before,after,focus,trace,add('case_context',`${id}.json`,Buffer.from(JSON.stringify({
     run_id:c.run_id,case_id:id,serial:c.serial,api:c.api,build_role:c.build_role,
     source_sha256:c.source_sha256,apk_sha256:c.apk_sha256,command:c.command,
     started_at:c.started_at,finished_at:c.finished_at,exit_code:0,
    })))];
    return c;
   })};
  const good=validate(manifest,root);
  assert.equal(good.status,'PASS',good.errors.join('\n'));
  for(const [label,change,expected] of [
   ['wrong source',m=>m.cases[1].source_sha256='c'.repeat(64),'source'],
   ['wrong APK',m=>m.cases[1].apk_sha256='c'.repeat(64),'APK'],
   ['wrong run',m=>m.cases[1].run_id='other-run','run'],
   ['missing context',m=>m.cases[1].evidence=m.cases[1].evidence.filter(a=>a.kind!=='case_context'),'case_context'],
   ['swapped context',m=>m.cases[1].evidence=m.cases[1].evidence.map(a=>a.kind==='case_context'?m.cases[2].evidence.find(b=>b.kind==='case_context'):a),'case_id'],
  ]){
   const changed=structuredClone(manifest);change(changed);
   const result=validate(changed,root);
   assert.equal(result.status,'FAIL',`${label} was accepted`);
   assert.ok(result.errors.some(e=>e.includes(expected)),`${label}: ${result.errors.join(';')}`);
  }
 } finally {rmSync(root,{recursive:true,force:true});}
});
