import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseDeviceLog,inspectCapturedInterval} from './diagnostic-interval.mjs';
function fixture(){
 const raw=[
  '10-20 11:00:00.000 100 100 I ActivityManager: Start proc 200:com.pawmate.pawmate_mobile/u0a1 for activity',
  '10-20 11:00:01.000 200 200 I flutter : 00:00 +1: D122 host checkpoint ANDROID-P1-05-360x800',
  '10-20 11:00:02.000 200 200 I flutter : rendered',
  '10-20 11:00:04.000 200 200 I flutter : 00:03 +2: All tests passed!',
 ].join('\n');
 const packets=['top','end'].map((stage,i)=>({id:'ANDROID-P1-05-360x800',run:'host-standard-360',stage,at:`2026-10-20T04:00:0${2+i}Z`,png_sha256:'fixture'}));
 return {rows:parseDeviceLog(raw,{year:2026,utcOffsetMinutes:420}),id:packets[0].id,packets,packageName:'com.pawmate.pawmate_mobile',runtime:{exit_code:0,capture_error:null,started_at:'2026-10-20T03:59:00Z',ended_at:'2026-10-20T04:00:05Z'},timezoneProven:true};
}
test('positive case links device PID, explicit offset, both checkpoints and suite end',()=>{const x=inspectCapturedInterval(fixture());assert.equal(x.decision,'PASS_CAPTURED_CASE_INTERVAL_SCAN_ONLY');assert.equal(x.pid,200);assert.equal(x.start_line,2);});
for(const [name,mutation] of [
 ['timezone assumption',x=>x.timezoneProven=false],
 ['wrong package',x=>x.packageName='other.app'],
 ['missing case marker',x=>x.rows=x.rows.filter(r=>!r.message.includes('checkpoint'))],
 ['duplicate case marker',x=>x.rows.push({...x.rows[1]})],
 ['missing suite end',x=>x.rows.pop()],
 ['wrong checkpoint ID',x=>x.packets[1].id='OTHER'],
 ['outside device interval',x=>x.packets[0].at='2026-10-20T03:00:00Z'],
 ['wrong packet run',x=>x.packets[1].run='OTHER'],
 ['failed runtime',x=>x.runtime.exit_code=1],
 ['host runtime does not bracket device',x=>x.runtime.ended_at='2026-10-20T04:00:03Z'],
])test(`reject ${name}`,()=>{const x=fixture();mutation(x);assert.throws(()=>inspectCapturedInterval(x));});
test('fatal in another process is retained, not ignored by package filter',()=>{const x=fixture();x.rows[2].text='FATAL EXCEPTION: collector';x.rows[2].pid=999;assert.equal(inspectCapturedInterval(x).decision,'UNRESOLVED_DIAGNOSTICS');});
test('app error priority is not hidden by generic fatal pattern',()=>{const x=fixture();x.rows[2].priority='E';assert.equal(inspectCapturedInterval(x).failures.length,1);});
