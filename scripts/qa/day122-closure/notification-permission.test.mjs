import test from 'node:test';import assert from 'node:assert/strict';import {permissionSnapshot,collectorEvents} from './notification-permission.mjs';
test('Snapshot grant and user-set/user-fixed exactly, reject absent permission',()=>{
 assert.deepEqual(permissionSnapshot('android.permission.POST_NOTIFICATIONS: granted=false, flags=[ USER_SET|USER_FIXED|USER_SENSITIVE_WHEN_DENIED]'),{granted:false,user_set:true,user_fixed:true});
 assert.deepEqual(permissionSnapshot('  android.permission.POST_NOTIFICATIONS\n'),{granted:false,user_set:false,user_fixed:false});assert.throws(()=>permissionSnapshot('unknown package'));
});
test('No READY yet is an observed pending state, malformed events not success',()=>{
 assert.deepEqual(collectorEvents('PENDING'),[]);const row={stage:'CONNECTING',run_id:'r',case_id:'c'};assert.deepEqual(collectorEvents(JSON.stringify(row)),[row]);assert.throws(()=>collectorEvents('bad json'));assert.throws(()=>collectorEvents('{}'));
});
