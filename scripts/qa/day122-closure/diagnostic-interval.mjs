import assert from 'node:assert/strict';

const fatal = /FATAL EXCEPTION|ANR in|Fatal signal|E\/flutter|Unhandled Exception|PlatformException|EXCEPTION CAUGHT BY FLUTTER|Some tests failed|Lost \d+ log messages|chatty.*expire/i;
export function parseDeviceLog(text, {year, utcOffsetMinutes}) {
  assert(Number.isInteger(year));
  assert(Number.isInteger(utcOffsetMinutes) && Math.abs(utcOffsetMinutes) <= 14*60);
  return text.split(/\r?\n/).flatMap((text,index) => {
    const match = /^(\d\d)-(\d\d) (\d\d):(\d\d):(\d\d)\.(\d{3})\s+(\d+)\s+(\d+)\s+([VDIWEF])\s+([^:]+):\s?(.*)$/.exec(text);
    if (!match) return [];
    const [,month,day,hour,minute,second,ms,pid,tid,priority,tag,message] = match;
    return [{line:index+1,text,pid:Number(pid),tid:Number(tid),priority,tag:tag.trim(),message,
      epoch:Date.UTC(year,+month-1,+day,+hour,+minute,+second,+ms)-utcOffsetMinutes*60000}];
  });
}

export function inspectCapturedInterval({rows,id,packets,packageName,runtime,timezoneProven}) {
  assert(timezoneProven === true, 'Device timezone proof required, not host clock assumption');
  assert.equal(runtime.exit_code,0);assert.equal(runtime.capture_error,null);
  assert.equal(packets.length,2,'Pinned top/end packets required');
  for(const packet of packets){assert.equal(packet.id,id);assert(packet.png_sha256);assert(Number.isFinite(Date.parse(packet.at)));}
  assert.deepEqual(packets.map(x=>x.stage),['top','end']);
  assert.equal(packets[0].run,packets[1].run);
  assert(Date.parse(packets[1].at)>=Date.parse(packets[0].at));
  const label=id.startsWith('ANDROID-STRESS-')?`D122 host stress ${id.slice(15)}`:`D122 host checkpoint ${id}`;
  const markers=rows.filter(x=>x.tag==='flutter'&&x.message.endsWith(label));
  assert.equal(markers.length,1,'Exactly one exact testcase marker required');
  const start=markers[0];
  const owner=rows.filter(x=>x.line<start.line&&x.message.includes(`Start proc ${start.pid}:${packageName}/`)).at(-1);
  assert(owner,'ActivityManager PID/package ownership required');
  const candidates=rows.filter(x=>x.line>start.line&&x.pid===start.pid&&x.tag==='flutter'&&(/D122 host (checkpoint|stress) /.test(x.message)||x.message.endsWith('All tests passed!')));
  assert(candidates.length>0,'Test interval end marker missing');
  const end=candidates[0];
  assert(end.epoch>start.epoch);
  const suiteEnd=rows.find(x=>x.line>=end.line&&x.pid===start.pid&&x.tag==='flutter'&&x.message.endsWith('All tests passed!'));
  assert(suiteEnd,'Suite completion missing');
  for(const packet of packets){const at=Date.parse(packet.at);assert(at>=start.epoch&&at<=end.epoch,'Checkpoint outside exact device case interval');}
  if(runtime.started_at){assert(start.epoch>=Date.parse(runtime.started_at));assert(suiteEnd.epoch<=Date.parse(runtime.ended_at));}
  const interval=rows.filter(x=>x.line>=start.line&&x.line<=end.line);
  // Scan every process in the interval; never hide a collector/system fatal.
  const failures=interval.filter(x=>fatal.test(x.text)||x.priority==='F'||(x.pid===start.pid&&x.priority==='E'));
  return {id,decision:failures.length?'UNRESOLVED_DIAGNOSTICS':'PASS_CAPTURED_CASE_INTERVAL_SCAN_ONLY',
    pid:start.pid,owner_line:owner.line,package:packageName,device_start:new Date(start.epoch).toISOString(),device_end:new Date(end.epoch).toISOString(),
    start_line:start.line,end_line:end.line,suite_end_line:suiteEnd.line,lines_scanned:interval.length,
    checkpoints:packets.map(p=>({run:p.run,stage:p.stage,at:p.at,png_sha256:p.png_sha256})),failures,
    limits:'Historical retained log, exact case/PID/time linked. No new runtime, visual, native interaction, TalkBack, or full-device-lifetime acceptance.'};
}
