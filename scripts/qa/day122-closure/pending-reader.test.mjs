import test from 'node:test';import assert from 'node:assert/strict';
import {readPendingBridge,pendingPath} from './pending-reader.mjs';
import {collectCheckpoints} from './process-lifecycle.mjs';
const implementation=process.env.D122_MUTATE_PENDING_READ==='1'?read=>JSON.parse(read()):readPendingBridge;
const error=(stderr,status=1,stdout='')=>Object.assign(Error(stderr),{status,stdout,stderr,signal:null});
const missing=()=>error(`cat: ${pendingPath}: No such file or directory\r\n`);
test('pending file removed after previous ACK is only a wait, not native failure',async()=>{
  let reads=0;const packets=[];
  const result=await collectCheckpoints({expected:2,closed:()=>false,deadline:100,now:()=>0,sleep:async()=>{},
    read:()=>implementation(()=>{reads++;if(reads===2)throw missing();return JSON.stringify({sequence:reads===1?1:2});}),
    accept:p=>{packets.push(p);return true;}});
  assert.equal(result,2);assert.equal(reads,3);assert.deepEqual(packets,[{sequence:1},{sequence:2}]);
});
test('one successful read returns original packet without extra probe',()=>{
 let calls=0;const p={run:'fixture',sequence:1};assert.deepEqual(implementation(()=>{calls++;return JSON.stringify(p);}),p);assert.equal(calls,1);
});
test('permission errors are not treated as missing checkpoint',()=>{
 const e=error(`cat: ${pendingPath}: Permission denied`);assert.throws(()=>implementation(()=>{throw e;}),x=>x===e);
});
test('unknown package and ADB offline failures preserve the original error',()=>{
 for(const text of ['run-as: unknown package: com.pawmate.pawmate_mobile','error: device offline']){const e=error(text);assert.throws(()=>implementation(()=>{throw e;}),x=>x===e);}
});
test('wrong path, non-1 exit, extra stderr or stdout cannot be swallowed',()=>{
 for(const e of [error('cat: other.json: No such file or directory'),error(`cat: ${pendingPath}: No such file or directory`,2),error(`cat: ${pendingPath}: No such file or directory\ntransport failed`),error(`cat: ${pendingPath}: No such file or directory`,1,'partial')])assert.throws(()=>implementation(()=>{throw e;}),x=>x===e);
});
test('empty and partial JSON reads fail rather than become a wait',()=>{
 for(const raw of ['','{','{"sequence":'])assert.throws(()=>implementation(()=>raw),SyntaxError);
});
test('success JSON must be an object',()=>{
 // Shape protection is independent of the missing-file regression mutation.
 for(const raw of ['null','[]','1'])assert.throws(()=>readPendingBridge(()=>raw),/object/);
});
test('a signalled read cannot be treated as normal missing file',()=>{
 const e=missing();e.signal='SIGTERM';assert.throws(()=>implementation(()=>{throw e;}),x=>x===e);
});
