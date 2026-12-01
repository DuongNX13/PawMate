import test from 'node:test';import assert from 'node:assert/strict';
import {observedShell} from './observed-shell.mjs';
import {readPendingBridge,pendingPath} from './pending-reader.mjs';
const mutation=process.env.D122_MUTATE_COMMAND_DIAGNOSTICS==='1';
function harness(execute,record,options={}) {
  let clock=0;
  if(mutation)return execute(options.command??'run-as pkg cat pending.json');
  return observedShell({command:'run-as pkg cat pending.json',identity:{run:'local',case:'health',serial:'fixture'},
    execute,record,now:()=>`time-${clock}`,monotonic:()=>++clock,...options});
}
test('success preserves output and records the exact command and bounded duration',()=>{
 const rows=[];assert.equal(harness(()=>'{"sequence":1}',r=>rows.push(r)),'{"sequence":1}');
 assert.equal(rows[0].kind,'start');assert.equal(rows[1].kind,'success');
 assert.equal(rows[1].command,'run-as pkg cat pending.json');assert.equal(rows[1].exit_code,0);
 assert.equal(rows[1].duration_ms,1);assert.equal(rows[1].child_identity,'NOT_EXPOSED_BY_EXEC_FILE_SYNC');
});
test('timeout retains code, command interval, streams and original error; never becomes pending wait',()=>{
 const rows=[];const error=Object.assign(Error('ETIMEDOUT'),{code:'ETIMEDOUT',status:null,signal:'SIGTERM',pid:1234,
  syscall:'spawnSync adb.exe',path:'adb.exe',spawnargs:['-s','fixture','shell','cat'],stdout:'partial',stderr:'transport diagnostic'});
 assert.throws(()=>readPendingBridge(()=>harness(()=>{throw error;},r=>rows.push(r))),x=>x===error);
 assert.equal(rows.length,2);assert.equal(rows[1].code,'ETIMEDOUT');assert.equal(rows[1].pid,1234);
 assert.equal(rows[1].stdout,'partial');assert.equal(rows[1].stderr,'transport diagnostic');
 assert.deepEqual(rows[1].spawnargs,error.spawnargs);assert.equal(rows[1].duration_ms,1);
});
test('the exact expected absent-pending error remains a wait, with raw failure retained',()=>{
 const rows=[];const error=Object.assign(Error('missing'),{status:1,stdout:'',stderr:`cat: ${pendingPath}: No such file or directory`,signal:null});
 assert.equal(readPendingBridge(()=>harness(()=>{throw error;},r=>rows.push(r))),null);
 assert.equal(rows[1].status,1);assert.equal(rows[1].stderr,error.stderr);
});
test('intent-write failure prevents dispatch',()=>{
 let dispatches=0;const error=Error('disk full');
 assert.throws(()=>harness(()=>{dispatches++;return '';},()=>{throw error;}),x=>x===error);
 assert.equal(dispatches,0);
});
test('failure-write failure preserves both errors and cannot become success',()=>{
 let writes=0;const original=Error('ADB failed'),writer=Error('disk full');
 assert.throws(()=>harness(()=>{throw original;},()=>{if(++writes===2)throw writer;}),e=>
   e instanceof AggregateError&&e.errors[0]===original&&e.errors[1]===writer);
});
test('a permission failure is still propagated unchanged',()=>{
 const error=Object.assign(Error('permission'),{status:1,stderr:`cat: ${pendingPath}: Permission denied`});
 assert.throws(()=>readPendingBridge(()=>harness(()=>{throw error;},()=>{})),x=>x===error);
});
