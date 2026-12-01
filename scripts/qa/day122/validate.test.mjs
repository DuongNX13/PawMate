import test from 'node:test';
import assert from 'node:assert/strict';
import {responsiveInventory} from './entry.mjs';
import {TALKBACK_IDS,validateAcceptance} from './validate.mjs';
const ref={path:'fixture/retained-artifact',bytes:17,sha256:'a'.repeat(64)};
const verify=r=>{assert.equal(r.sha256,ref.sha256);assert.equal(r.bytes,17);};
function fixture(){
  const common={verdict:'PASS',source_fingerprint:'b'.repeat(64),device_api:35,proof:'ANDROID_NATIVE',at:'2026-10-20T03:00:00Z',actual:'Observed outcome matches fixture oracle',evidence:[ref,ref],installed_apk:ref};
  return {day:122,source_fingerprint:common.source_fingerprint,
    responsive:responsiveInventory().map(r=>({...common,id:r.id,visual_review:'PASS',p0_p1_visual_defects:0,native_metrics:true,fake_insets:false})),
    talkback:TALKBACK_IDS.map(id=>({...common,id,service_bound_before:true,service_bound_after:true,touch_exploration:true,focus_event:{type:'TYPE_VIEW_ACCESSIBILITY_FOCUSED',matches_target:true,evidence:ref},action_outcome:'Focused control activated once and expected state observed',video_review:'PASS',video:ref})),
    diagnostics:{fatal:0,anr:0,unreviewed_candidates:0,evidence:ref},
    native:Object.fromEntries(['production_smoke','native_ime','system_back','system_permissions','edge_to_edge'].map(k=>[k,{verdict:'PASS',evidence:[ref,ref]}])),
    cleanup:{decision:'PASS',evidence:ref}};
}
test('positive contract fixture accepted, not device evidence',()=>assert.equal(validateAcceptance(fixture(),verify).decision,'PASS'));
const negatives={
  'missing responsive row':m=>m.responsive.pop(),
  'duplicate row':m=>m.responsive[1]=m.responsive[0],
  'NOT_RUN is not PASS':m=>m.responsive[0].verdict='NOT_RUN',
  'widget target is not native':m=>m.responsive[0].proof='WIDGET_NOT_NATIVE',
  'fake inset is not native':m=>m.responsive[0].fake_insets=true,
  'missing visual review':m=>m.responsive[0].visual_review='REVIEW_REQUIRED',
  'wrong source':m=>m.talkback[0].source_fingerprint='c'.repeat(64),
  'input focus is not accessibility focus':m=>m.talkback[0].focus_event.type='TYPE_VIEW_FOCUSED',
  'service enabled is not action proof':m=>m.talkback[0].action_outcome='',
  'missing video':m=>delete m.talkback[0].video,
  'service disconnected':m=>m.talkback[0].service_bound_after=false,
  'permission fixture not system proof':m=>m.native.system_permissions.verdict='FIXTURE_ONLY',
  'unreviewed fatal':m=>m.diagnostics.unreviewed_candidates=1,
  'cleanup unverified':m=>m.cleanup.decision='INCONCLUSIVE',
  'artifact changed':m=>m.cleanup.evidence={...ref,sha256:'d'.repeat(64)},
};
for(const [name,mutate]of Object.entries(negatives)) test(`reject ${name}`,()=>{const m=fixture();mutate(m);assert.throws(()=>validateAcceptance(m,verify));});
