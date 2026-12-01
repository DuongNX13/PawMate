import test from 'node:test';import assert from 'node:assert/strict';
import {observedAdb} from './observed-adb.mjs';
const identity={run:'local-r17',case:'ACK2',serial:'fixture'};
function invoke(args,execute,rows,options={timeout:15000}) {
 let time=0;
 return observedAdb({args,options,identity,execute,record:r=>rows.push(r),
  now:()=>`time-${time}`,monotonic:()=>++time});
}
for(const operation of ['push','install','shell','exec-out']) {
 test(`${operation}: exact arguments/output/timeout retained at one boundary`,()=>{
  const args=['-s','fixture',operation,'fixture-only'];const rows=[];
  const output=operation==='exec-out'?Buffer.from([137,80,78,71]):'fixture output';
  const result=invoke(args,(actual,options)=>{assert.deepEqual(actual,args);assert.equal(options.timeout,15000);return output;},rows);
  assert.strictEqual(result,output);assert.equal(rows.length,2);
  assert.equal(rows[0].command,JSON.stringify(args));assert.equal(rows[1].kind,'success');
  assert.equal(rows[1].identity.operation,operation);assert.equal(rows[1].stdout_bytes,output.length);
 });
}
test('push timeout retains original error, arguments, PID, partial streams and exact interval; no retry',()=>{
 const args=['-s','fixture','push','host-ack2.json','/data/local/tmp/qa-ack2.json'];
 const error=Object.assign(Error('fixture ETIMEDOUT'),{code:'ETIMEDOUT',pid:123,status:null,signal:'SIGTERM',
  path:'fixture-adb',syscall:'spawnSync fixture-adb',spawnargs:args,stdout:Buffer.from('partial'),stderr:Buffer.from('sync failure')});
 let calls=0;const rows=[];
 assert.throws(()=>invoke(args,()=>{calls++;throw error;},rows),e=>e===error);
 assert.equal(calls,1);assert.equal(rows.length,2);const failure=rows[1];
 assert.equal(failure.code,'ETIMEDOUT');assert.equal(failure.pid,123);
 assert.deepEqual(failure.spawnargs,args);assert.equal(failure.stdout,'partial');assert.equal(failure.stderr,'sync failure');
 assert.equal(failure.duration_ms,1);assert.equal(failure.started_at,'time-0');assert.equal(failure.finished_at,'time-1');
});
test('diagnostic writer unavailable prevents any ADB dispatch',()=>{
 let calls=0;const failure=Error('fixture disk failure');
 assert.throws(()=>observedAdb({args:['-s','fixture','push'],options:{timeout:15000},identity,
  execute:()=>{calls++;return '';},record:()=>{throw failure;}}),e=>e===failure);
 assert.equal(calls,0);
});
test('missing bounded timeout fails before dispatch',()=>{
 let calls=0;
 assert.throws(()=>observedAdb({args:['-s','fixture','push'],options:{},identity,
  execute:()=>{calls++;return '';},record:()=>{}}));assert.equal(calls,0);
});
