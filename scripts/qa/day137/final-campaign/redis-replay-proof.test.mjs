import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {validateRedisReplayEffect,captureRedisReplayEffect} from './redis-replay-proof.mjs';
const expected={runId:'unit-run',actionId:'unit-action',keys:['auth:session:unit','auth:user-sessions:unit']};
const fixture=()=>({kind:'OWNED_REDIS_MONITOR_CLOSED_INTERVAL',...expected,keys:[...expected.keys].sort(),startMarker:'unit-start',stopMarker:'unit-stop',startServerTime:100,stopServerTime:101,closed:true,collectorErrors:0,observedCommands:3,events:[{command:'get',keys:[expected.keys[0]],serverTime:100.5,argumentDigest:'a'.repeat(64)}]});
test('modeled offline read-only interval passes (not a runtime observation)',()=>assert.equal(validateRedisReplayEffect(fixture(),expected),true));
for(const command of ['set','pexpire','pexpireat','expire','expireat','persist','del','unlink','zadd','eval','rename','restore'])test('rejects session mutation even when TTL extension is only 1ms: '+command,()=>{
  const p=fixture();p.events[0].command=command;assert.throws(()=>validateRedisReplayEffect(p,expected),/REPLAY_SESSION_WRITE_OR_EXPIRY_EFFECT/);
});
for(const [name,change]of Object.entries({missing:p=>p.kind='missing',open:p=>p.closed=false,error:p=>p.collectorErrors=1,wrongKey:p=>p.keys=['other'],reversed:p=>p.stopServerTime=99,outside:p=>p.events[0].serverTime=102,noCapture:p=>p.observedCommands=0,wrongAction:p=>p.actionId='other',unknownKey:p=>p.events[0].keys=['other']}))test('rejects '+name,()=>{const p=fixture();change(p);assert.throws(()=>validateRedisReplayEffect(p,expected));});

function collectorFixture(){
  const monitor=new EventEmitter(),captures=[];let disconnected=false,time=100;
  monitor.disconnect=()=>{disconnected=true;};
  const emit=(...args)=>monitor.emit('monitor',time+=0.001,args);
  const redis={duplicate:()=>({monitor:async()=>monitor}),echo:async value=>{emit('echo',value);}};
  const x={redis,plan:{runId:expected.runId},write:(name,p)=>captures.push({name,proof:structuredClone(p)})};
  return {monitor,emit,x,captures,disconnected:()=>disconnected};
}
test('collector closes acknowledged interval, excludes unrelated values and disconnects',async()=>{
  const f=collectorFixture();
  const r=await captureRedisReplayEffect(f.x,expected.keys,expected.actionId,async()=>{f.emit('get','unrelated-secret');f.emit('pttl',expected.keys[0]);return 'result';});
  assert.equal(r.result,'result');assert.equal(r.proof.observedCommands,4);assert.equal(r.proof.events.length,1);
  assert(!JSON.stringify(r.proof).includes('unrelated-secret'));assert(f.disconnected());assert.equal(f.monitor.listenerCount('monitor'),0);assert.equal(f.captures.length,1);
});
test('collector preserves first failure with an open interval',async()=>{
  const f=collectorFixture();await assert.rejects(()=>captureRedisReplayEffect(f.x,expected.keys,expected.actionId,async()=>{throw Error('PERFORM_FAILURE');}),/PERFORM_FAILURE/);
  assert.equal(f.captures[0].proof.closed,false);assert(f.disconnected());
});
test('collector preserves rejected keyed write before throwing',async()=>{
  const f=collectorFixture();await assert.rejects(()=>captureRedisReplayEffect(f.x,expected.keys,expected.actionId,async()=>f.emit('pexpire',expected.keys[0],'1')),/REPLAY_SESSION_WRITE_OR_EXPIRY_EFFECT/);
  assert.equal(f.captures[0].proof.events[0].command,'pexpire');assert(f.disconnected());
});
for(const event of ['error','close'])test('collector '+event+' during marker is fatal to capture',async()=>{
  const f=collectorFixture();f.x.redis.echo=async()=>{f.monitor.emit(event,Error('UNIT'));};
  await assert.rejects(()=>captureRedisReplayEffect(f.x,expected.keys,expected.actionId,async()=>{}),/REPLAY_REDIS_COLLECTOR_FAILURE/);
  assert.equal(f.captures[0].proof.collectorErrors,1);assert(f.disconnected());
});
test('marker deadline fails closed without waiting five real seconds',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});const f=collectorFixture();f.x.redis.echo=async()=>{t.mock.timers.tick(5001);};
  await assert.rejects(()=>captureRedisReplayEffect(f.x,expected.keys,expected.actionId,async()=>{}),/REPLAY_REDIS_MARKER_TIMEOUT/);
  assert(f.disconnected());
});
test('capture limit fails closed and preserves collector error',async()=>{
  const f=collectorFixture();await assert.rejects(()=>captureRedisReplayEffect(f.x,expected.keys,expected.actionId,async()=>{for(let i=0;i<5001;i++)f.emit('get','unrelated');}));
  assert(f.captures[0].proof.collectorErrors>0);
});
test('invalid key contract fails before opening connection',async()=>{
  const f=collectorFixture();await assert.rejects(()=>captureRedisReplayEffect(f.x,['duplicate','duplicate'],expected.actionId,async()=>{}),/REPLAY_REDIS_KEYS/);assert.equal(f.captures.length,0);
});
test('action interval must be inside the closed capture window',()=>{
  assert(validateRedisReplayEffect(fixture(),{...expected,startedAt:new Date(100001).toISOString(),endedAt:new Date(100999).toISOString()}));
  assert.throws(()=>validateRedisReplayEffect(fixture(),{...expected,startedAt:new Date(99999).toISOString(),endedAt:new Date(100999).toISOString()}),/REPLAY_REDIS_ACTION_INTERVAL/);
});
for(const [name,change]of Object.entries({sameMarker:p=>p.stopMarker=p.startMarker,wrongRun:p=>p.runId='other',badDigest:p=>p.events[0].argumentDigest='not-a-hash'}))test('rejects '+name,()=>{const p=fixture();change(p);assert.throws(()=>validateRedisReplayEffect(p,expected));});
