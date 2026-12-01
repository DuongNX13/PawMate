import test from 'node:test';import assert from 'node:assert/strict';
import {awaitTalkBackReady,talkBackReady} from './talkback-readiness.mjs';
const ready={services:'touchExplorationEnabled=true Bound services:{Service[label=TalkBack, feedbackType[]]}',touch:'1',enabled:'1',configured:'com.google.android.marvin.talkback/com.google.android.marvin.talkback.TalkBackService'};
test('R23 bound but transient touch0 must not be considered ready',()=>{
  assert.equal(talkBackReady({...ready,touch:'0',services:ready.services.replace('=true','=false')}),false);
  for(const bad of [{touch:'0'},{enabled:'0'},{configured:ready.configured+'overlay'},{services:'touchExplorationEnabled=true Bound services:{}'}])assert.equal(talkBackReady({...ready,...bad}),false);
});
test('Wait through transient bound/touch0, require two consistent observations',async()=>{
  let time=0,index=0;const states=[{...ready,touch:'0'},ready,ready];const observed=[];
  const result=await awaitTalkBackReady({readState:async()=>states[index++],now:()=>time,sleep:async ms=>{time+=ms;},record:s=>observed.push(s)});
  assert.equal(result,ready);assert.equal(index,3);assert.equal(time,300);
});
test('Persistent failure hits bounded deadline; read errors never swallowed',async()=>{
  let time=0;await assert.rejects(awaitTalkBackReady({readState:async()=>({...ready,touch:'0'}),now:()=>time,sleep:async ms=>{time+=ms;},timeout:500}),/deadline/);assert.equal(time,500);
  await assert.rejects(awaitTalkBackReady({readState:async()=>{throw Error('ADB offline');}}),/ADB offline/);
});
