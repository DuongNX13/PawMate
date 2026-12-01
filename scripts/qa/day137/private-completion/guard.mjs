import fs from 'node:fs';
import assert from 'node:assert/strict';

export const LIMITS=Object.freeze({cloud:36,ordinary:25,cleanup:11,runtime:40,auth:0,objects:3,minutes:120});
// A distinct private-only contract, not fabricated completed combined lanes.
// One exclusive child owns this journal. Every claim is fsync'd before dispatch.
export function openPrivateGuard({contract,journal,clock=Date.now}) {
  assert.deepEqual(contract.limits,LIMITS,'EXACT_PRIVATE_LIMITS');
  assert.equal(contract.origin,'https://qeoowayxfqyhfcgnrfnv.supabase.co');
  assert.equal(contract.authority,'latest-human-Day137-completion');
  assert.equal(contract.syntheticOnly,false);
  assert.equal(contract.owned.auth.length,0);
  assert.equal(contract.owned.objects.length,3);
  assert(contract.owned.objects.every(x=>x.lane==='private'&&x.runId===contract.runId));
  assert.equal(new Set(contract.owned.objects.map(x=>x.bucket+'/'+x.key)).size,3);
  const fd=fs.openSync(journal,'wx'),start=clock(),deadline=start+LIMITS.minutes*60000;
  let seq=0,failed=false,closed=false,phase='ordinary';
  const counts={cloud:0,ordinary:0,cleanup:0,runtime:0},pending=new Map(),ids=new Set();
  const emit=e=>{fs.writeSync(fd,JSON.stringify({seq:seq++,at:clock(),runId:contract.runId,...e})+'\n');fs.fsyncSync(fd);};
  emit({type:'START',deadline,sourceFingerprint:contract.sourceFingerprint,harnessFingerprint:contract.harnessFingerprint});
  return {
    syntheticOnly:false,runId:contract.runId,owned:structuredClone(contract.owned),
    snapshot:()=>({active:'private',deadline,failed,closed,...counts,pending:[...pending.values()]}),
    claim({lane,kind,phase:p='ordinary',actionId}) {
      assert(!closed&&lane==='private'&&['cloud','runtime'].includes(kind)&&['ordinary','cleanup'].includes(p));
      assert(/^[a-zA-Z0-9:_-]{1,100}$/.test(actionId)&&!ids.has(actionId),'ACTION_REPLAY');
      assert(clock()<deadline-(p==='ordinary'?15*60000:0),'DEADLINE_RESERVE');
      assert(p==='cleanup'||(!failed&&phase==='ordinary'),'NO_ORDINARY_AFTER_FAILURE');
      assert(counts[kind]<LIMITS[kind]&&(kind!=='cloud'||counts[p]<LIMITS[p]),'BUDGET_BEFORE_DISPATCH');
      const row={lane,kind,phase:p,actionId,at:clock()};counts[kind]++;if(kind==='cloud')counts[p]++;
      if(p==='cleanup')phase=p;ids.add(actionId);pending.set(actionId,row);emit({type:'CLAIM',...row});return row;
    },
    settle(actionId,status) {assert(!closed&&pending.has(actionId));assert(Number.isInteger(status)&&status>=0&&status<=599);emit({type:'SETTLE',actionId,status});pending.delete(actionId);},
    fail(code) {assert(!closed&&/^[A-Z0-9_]{1,80}$/.test(code));failed=true;emit({type:'FAILURE',code});},
    close() {assert(!closed&&pending.size===0);emit({type:'CLOSE',counts,failed});closed=true;fs.closeSync(fd);return {counts,failed,closed,deadline};},
  };
}
