import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateClosureCheckpoint as checkpoint, validateLegacyReportPacket,
  validateNativeAction as action, validateDiagnostics, validateCleanup} from './checkpoint.mjs';
const h = 'a'.repeat(64), source = 'b'.repeat(64);
const expected = {run:'closure-r4',id:'ANDROID-DT-08-360x800',screen:'RescueReportReviewSheet',
  stage:'top',apk_sha256:h,source_fingerprint:source,width:360,height:800,font_scale:1,
  not_before:'2026-10-20T10:00:00Z',required_keys:['rescue-report-review-sheet'],required_text:['Kiểm tra tin báo mất']};
const sample = () => ({...expected,sequence:1,physical:[1080,2400],dpr:3,
  at:'2026-10-20T10:00:01Z',host_capture_at:'2026-10-20T10:00:02Z',
  foreground_keys:['rescue-report-review-sheet'],visible_text:['Kiểm tra tin báo mất']});
test('positive checkpoint validates identity, not visual/native acceptance',()=>{
  assert.deepEqual(checkpoint(sample(),expected),{identity_valid:true,visual_review:'REQUIRED',native_acceptance:false});
});
for(const [name,patch] of Object.entries({run:{run:'stale'},case:{id:'wrong'},screen:{screen:'RescueInfoFormScreen'},
  apk:{apk_sha256:'c'.repeat(64)},source:{source_fingerprint:'c'.repeat(64)},
  foreground:{foreground_keys:[]},text:{visible_text:['Hoàn thiện hồ sơ']},
  time:{at:'2026-10-19T10:00:01Z'},delay:{host_capture_at:'2026-10-20T11:00:02Z'},viewport:{dpr:1}})) {
  test(`checkpoint rejects wrong ${name}`,()=>assert.throws(()=>checkpoint({...sample(),...patch},expected)));
}
test('historical DT08 wrong-screen capture rejected; controlled legacy mutation must be RED',()=>{
  const old=JSON.parse(fs.readFileSync(new URL('../../../output-evidence/ui-v033-v034-runtime/day-122/host-20261020-r2/host-standard-360/079-ANDROID-DT-08-360x800-top.json',import.meta.url)));
  if(process.env.D122_MUTATE_REPORT_GUARD==='1') {
    assert.throws(()=>validateLegacyReportPacket(old),'Old guard incorrectly accepts form capture');
  } else {
    // Prove this exact historical packet was accepted by the prior transport guard.
    assert.equal(validateLegacyReportPacket(old).identity_valid,true);
    const sameRun={...expected,run:old.run,not_before:'2026-10-20T04:00:00Z'};
    assert.throws(()=>checkpoint({...old,apk_sha256:h,source_fingerprint:source,font_scale:1},sameRun));
  }
});
const ae={run:'r4',case_id:'TB-RESCUE',action_id:'open',apk_sha256:h,source_fingerprint:source,
  driver_sha256:h,package:'com.pawmate.pawmate_mobile',window:7,label:'Xem chi tiết',outcome:{screen:'RescueCaseDetailScreen'}};
const asample=()=>({...ae,input_method:'automated_native_gesture',raw_driver_evidence:'driver.json',before_xml:'before.xml',after_xml:'after.xml',
  collector_exit:0,device_start_ms:100,device_end_ms:200,video:{first_frame_ms:90,last_frame_ms:210,decoded:true},
  service_before:{bound:true,touch_exploration:true},service_after:{bound:true,touch_exploration:true},
  focus_events:[{type:'TYPE_VIEW_ACCESSIBILITY_FOCUSED',device_ms:110,package:ae.package,window:7,label:ae.label}],
  target_obscured:false,actual_outcome:ae.outcome});
test('positive action fixture includes focus/input/outcome/video correlation',()=>assert.equal(action(asample(),ae).action_contract_valid,true));
for(const [name,patch] of Object.entries({focus:{focus_events:[]},input_focus:{focus_events:[{type:'TYPE_VIEW_FOCUSED'}]},
  driver:{driver_sha256:source},collector:{collector_exit:137},obscured:{target_obscured:true},
  outcome:{actual_outcome:null},video:{video:{first_frame_ms:150,last_frame_ms:210,decoded:true}},
  service:{service_after:{bound:false,touch_exploration:true}},raw:{raw_driver_evidence:null}})) {
  test(`action rejects missing/wrong ${name}`,()=>assert.throws(()=>action({...asample(),...patch},ae)));
}
const de={run:'r4',case_id:'one',device:'emulator-5556',start_ms:100,end_ms:200};
const ds={...de,first_device_ms:90,last_device_ms:210,writer_exit:0,unresolved_critical_errors:[]};
test('diagnostic positive covers exact device interval',()=>assert.equal(validateDiagnostics(ds,de),true));
test('diagnostic rejects ring buffer interval gap',()=>assert.throws(()=>validateDiagnostics({...ds,first_device_ms:150},de)));
test('diagnostic rejects unresolved collector fatal',()=>assert.throws(()=>validateDiagnostics({...ds,unresolved_critical_errors:['collector fatal']},de)));
const snap={settings:{font_scale:null},permissions:{location:{granted:false,user_set:true,user_fixed:false}},network:{wifi:true},avd_hash:h,source_fingerprint:source};
const cs={device_readback:true,settings_after:snap.settings,permissions_after:snap.permissions,network_after:snap.network,
  owned_processes_remaining:[],avd_hash_after:h,source_fingerprint_after:source};
test('cleanup positive is actual snapshot restoration',()=>assert.equal(validateCleanup(cs,snap),true));
for(const [name,patch] of Object.entries({offline:{device_readback:false},null_setting:{settings_after:{font_scale:'null'}},
  permission:{permissions_after:{location:{granted:true}}},network:{network_after:{wifi:false}},owned_process:{owned_processes_remaining:[123]}})) {
  test(`cleanup rejects ${name}`,()=>assert.throws(()=>validateCleanup({...cs,...patch},snap)));
}
