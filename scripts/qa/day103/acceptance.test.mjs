import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {validate,ids} from './acceptance.mjs';
const data=Buffer.from('{"type":"TYPE_VIEW_ACCESSIBILITY_FOCUSED","package":"com.pawmate.pawmate_mobile"}\n');
const hash=createHash('sha256').update(data).digest('hex');
const artifact=kind=>({kind,path:kind,bytes:data.length,sha256:hash});
const fixture=()=>({cases:ids.map(id=>({id,precondition:'fixture',command:'fixture',expected:'fixture',actual:'fixture',reviewer:'fixture-only',source_sha256:'a'.repeat(64),apk_sha256:'b'.repeat(64),started_at:'2026-09-07T01:00:00Z',finished_at:'2026-09-07T01:01:00Z',verdict:'PASS',exit_code:0,evidence:['video','focus_events','before_tree','after_tree'].map(artifact),collector_exit_code:0,service_bound_before:true,service_bound_after:true,touch_exploration:true,input_method:'human_native_emulator',video_review:'PASS',action_review:'PASS'}))});
const check=m=>validate(m,'/fixture',()=>data,()=>({size:data.length,isFile:()=>true}));
test('rejects JSON masquerading as video and XML even with matching hashes',()=>assert.equal(check(fixture()).status,'FAIL'));
for(const [name,mutate] of [
 ['missing case',m=>m.cases.pop()],
 ['duplicate case',m=>m.cases[1].id=m.cases[0].id],
 ['hash mismatch',m=>m.cases[0].evidence[0].sha256='0'.repeat(64)],
 ['missing video',m=>m.cases[9].evidence=m.cases[9].evidence.filter(a=>a.kind!=='video')],
 ['collector nonzero',m=>m.cases[9].collector_exit_code=137],
 ['unreviewed action',m=>m.cases[9].action_review='REVIEW_REQUIRED'],
 ['injected click',m=>m.cases[9].input_method='ACTION_CLICK'],
 ['inconclusive case',m=>m.cases[0].verdict='INCONCLUSIVE'],
 ['invalid timestamp',m=>m.cases[0].finished_at='bad'],
 ['path escape',m=>m.cases[0].evidence[0].path='../private'],
 ['empty evidence',m=>m.cases[0].evidence=[]]
])test(`rejects ${name}`,()=>{const m=fixture();mutate(m);assert.equal(check(m).status,'FAIL');});
test('rejects events without actual accessibility focus',()=>{
 const bytes=Buffer.from('{"type":"TYPE_WINDOW_CONTENT_CHANGED"}\n'),m=fixture();
 for(const c of m.cases)for(const a of c.evidence){a.bytes=bytes.length;a.sha256=createHash('sha256').update(bytes).digest('hex');}
 assert.equal(validate(m,'/fixture',()=>bytes,()=>({size:bytes.length,isFile:()=>true})).status,'FAIL');
});
