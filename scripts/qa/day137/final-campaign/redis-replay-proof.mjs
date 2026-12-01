// Owned-local Redis MONITOR only. No raw arguments, tokens or unrelated values are persisted.
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
const READS=new Set(['get','mget','exists','type','pttl','ttl','zrange','zscore','zcard']);
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
function validateActionInterval(proof,startedAt,endedAt){
  if(startedAt===undefined&&endedAt===undefined)return;
  const begin=Date.parse(startedAt),end=Date.parse(endedAt);
  assert(Number.isFinite(begin)&&end>=begin&&begin>=Math.floor(proof.startServerTime*1000)&&end<=Math.ceil(proof.stopServerTime*1000),'REPLAY_REDIS_ACTION_INTERVAL');
}

export function validateRedisReplayEffect(proof,{runId,actionId,keys,startedAt,endedAt}) {
  assert(proof&&proof.kind==='OWNED_REDIS_MONITOR_CLOSED_INTERVAL','REPLAY_REDIS_PROOF_REQUIRED');
  assert.equal(proof.runId,runId);assert.equal(proof.actionId,actionId);
  assert.deepEqual(proof.keys,[...keys].sort());
  assert.equal(proof.collectorErrors,0);assert.equal(proof.closed,true);
  assert(proof.startMarker&&proof.stopMarker&&proof.startMarker!==proof.stopMarker,'REPLAY_REDIS_MARKERS');
  assert(Number.isFinite(proof.startServerTime)&&proof.stopServerTime>=proof.startServerTime,'REPLAY_REDIS_ORDER');
  validateActionInterval(proof,startedAt,endedAt);
  assert(Number.isSafeInteger(proof.observedCommands)&&proof.observedCommands>=2,'REPLAY_REDIS_EMPTY_CAPTURE');
  for(const e of proof.events) {
    assert(e.serverTime>=proof.startServerTime&&e.serverTime<=proof.stopServerTime);
    assert(/^[a-f0-9]{64}$/.test(e.argumentDigest));
    assert(e.keys.length&&e.keys.every(k=>keys.includes(k)),'REPLAY_REDIS_KEY_BINDING');
    assert(READS.has(e.command),'REPLAY_SESSION_WRITE_OR_EXPIRY_EFFECT');
  }
  return true;
}

export async function captureRedisReplayEffect(x,keys,actionId,perform) {
  assert(keys.length>=2&&new Set(keys).size===keys.length,'REPLAY_REDIS_KEYS');
  const monitor=await x.redis.duplicate().monitor();
  const startMarker='d137-monitor-start-'+randomUUID(),stopMarker='d137-monitor-stop-'+randomUUID();
  const proof={kind:'OWNED_REDIS_MONITOR_CLOSED_INTERVAL',runId:x.plan.runId,actionId,keys:[...keys].sort(),startMarker,stopMarker,events:[],observedCommands:0,collectorErrors:0,closed:false};
  let active=false,waiter=null;
  const fail=()=>{proof.collectorErrors++;waiter?.reject(Error('REPLAY_REDIS_COLLECTOR_FAILURE'));};
  const receive=(time,args)=>{
    const command=String(args[0]).toLowerCase(),serverTime=Number(time);
    if(command==='echo'&&args[1]===startMarker){active=true;proof.startServerTime=serverTime;proof.observedCommands++;waiter?.resolve();return;}
    if(command==='echo'&&args[1]===stopMarker){proof.observedCommands++;proof.stopServerTime=serverTime;active=false;proof.closed=true;waiter?.resolve();return;}
    if(!active)return;
    proof.observedCommands++;if(proof.observedCommands>5000){fail();return;}
    const matched=keys.filter(k=>args.slice(1).includes(k));
    if(matched.length)proof.events.push({command,serverTime,keys:matched,argumentDigest:hash(args)});
  };
  monitor.on('monitor',receive);monitor.on('error',fail);monitor.on('close',fail);
  const marker=async value=>{
    let timer;
    const seen=new Promise((resolve,reject)=>{waiter={resolve,reject};timer=setTimeout(()=>reject(Error('REPLAY_REDIS_MARKER_TIMEOUT')),5000);});
    try{await Promise.all([x.redis.echo(value),seen]);}finally{clearTimeout(timer);waiter=null;}
  };
  try{
    await marker(startMarker);
    const result=await perform();
    await marker(stopMarker);
    validateRedisReplayEffect(proof,{runId:x.plan.runId,actionId,keys});
    return {result,proof};
  }finally{
    monitor.removeListener('monitor',receive);monitor.removeListener('error',fail);monitor.removeListener('close',fail);monitor.disconnect();
    x.write?.('redis-replay-'+actionId+'-effect.json',proof);
  }
}
