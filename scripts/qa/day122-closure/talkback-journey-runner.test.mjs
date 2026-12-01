import test from 'node:test';
import assert from 'node:assert/strict';
import {journeyPlan} from './journey-contract.mjs';
import {activate, awaitStageReply, focusByRightSwipe, remainingTalkBack, runTalkBackBatch, runTalkBackJourney,
  typeWithIme, validateMountedStage, validateRecipe} from './talkback-journey-runner.mjs';

const target = {label: 'Quay lại', package: 'qa', window: 5};

test('right swipe is bounded and must see exact window and accessibility focus', async () => {
  let n = 0;
  const device = {focused: async () => ({...target, window: n === 1 ? 6 : 5, viaCollector: n > 0}),
    swipeRight: async () => ++n, awaitFocusAdvance: async x => assert.equal(x,n)};
  await assert.rejects(focusByRightSwipe(device,target,1), /after 1 right swipes/);
  assert.equal(n,1);
  assert.equal((await focusByRightSwipe(device,target,2)).window,5);
  assert.equal(n,2);
  device.doubleTap = async () => ({exit_code:0});
  device.awaitAccessibilityAction = async () => ({...target, authority:'DRIVER_EXIT_ONLY'});
  await assert.rejects(activate(device,target,2), /No matching accessibility action/);
});

test('IME uses current keyboard package/window and checks each value', async () => {
  let current = target;
  const key = {label:'m',package:'ime',window:42,ime:true};
  const device={focused:async()=>({...current,viaCollector:true}),doubleTap:async()=>({}),
    awaitAccessibilityAction:async t=>({...t,authority:'ACCESSIBILITY_ACTION'}), imeVisible:async()=>true,
    imeKey:async()=>{current=key;return current;},fieldValue:async()=>'',awaitFieldValue:async(_,v)=>v};
  await typeWithIme(device,target,'m',[{label:'m',after:'m'}]);
  current=target;
  device.awaitFieldValue=async()=>'';
  await assert.rejects(typeWithIme(device,target,'m',[{label:'m',after:'m'}]), /IME outcome/);
  current=target;
  device.imeKey=async()=>({...key, ime:false});
  await assert.rejects(typeWithIme(device,target,'m',[{label:'m',after:'m'}]), /IME window/);
});

test('contract rejects partial recipe and covered or incorrect mounted route', () => {
  const identity={run:'e2-test',journey:'TB-VET'};
  const expected=journeyPlan(identity.journey,'rescue-fixture')[0];
  assert.throws(()=>validateRecipe(identity.journey,'rescue-fixture',{[expected.stage]:[]}), /exact contract/);
  const o={...identity,sequence:1,stage:expected.stage,screen:expected.screen,mounted_route:expected.route,
    foreground_route_current:true,stage_overlay:expected.overlay,input_method:'NONE_OBSERVER_ONLY',
    talkback_acceptance:false,assertions_met:true};
  validateMountedStage(o,expected,identity,1);
  assert.throws(()=>validateMountedStage({...o,mounted_route:'/vets'},expected,identity,1));
  assert.throws(()=>validateMountedStage({...o,assertions_met:false},expected,identity,1));
});

test('waits for real fixture result without counting absent/wrong-stage observations',async()=>{
  const pending={pending_stage:'shelter-chat',assertions_met:false,oracle_reason:'Message not mounted'};
  const actual={stage:'shelter-chat',assertions_met:true};
  let time=0,reads=0,first=[];
  const contract={stage:'shelter-chat',recordPending:r=>first.push(r),now:()=>time,
    wait:async()=>time+=150,timeout:400};
  assert.equal(await awaitStageReply({...contract,fetch:async()=>++reads===2?actual:pending}),actual);
  assert.deepEqual(first,[pending]);
  await assert.rejects(awaitStageReply({...contract,fetch:async()=>pending}),/Message not mounted/);
  await assert.rejects(awaitStageReply({...contract,fetch:async()=>({...pending,pending_stage:'false-route'})}),/shelter-chat/);
});

test('first failure is retained and next case still runs on one boot',async()=>{
  const identity={run:'e2-test',journey:'TB-VET'};
  const recipe=Object.fromEntries(journeyPlan(identity.journey,'rescue-fixture').map((s,i)=>[s.stage,i?[{kind:'activate',label:'Fixture'}]:[]]));
  const calls=[], records=[];
  const device={begin:async()=>calls.push('begin'),awaitStage:async()=>{throw Error('missing route');},
    finish:async()=>(calls.push('cleanup'),{cleanup:'PASS'})};
  const result=await runTalkBackBatch({boot:async()=>(calls.push('boot'),device),stop:async()=>calls.push('stop'),
    runOne:async(d,id)=>{
      calls.push(id);
      return id==='TB-VET'?runTalkBackJourney({device:d,identity,recipe,rescueId:'rescue-fixture',record:r=>records.push(r)}):{journey:id,decision:'NOT_RUN'};
    }});
  assert.deepEqual(calls.filter(c=>c.startsWith('TB-')),remainingTalkBack);
  assert.equal(calls.filter(c=>c==='boot').length,1);
  assert.equal(calls.at(-1),'stop');
  assert.equal(result[1].decision,'FAIL_HARNESS_PENDING_TRIAGE');
  assert.equal(records[0].message,'missing route');
});

test('operator lane performs no input itself and records the judged evidence per stage', async () => {
  const journey='TB-NOTIFICATIONS', rescueId='rescue-fixture';
  const identity={run:'e2-op',journey,rescueId};
  const plan=journeyPlan(journey,rescueId);
  const recipe=Object.fromEntries(plan.map(x=>[x.stage,x.stage===plan[0].stage?[]:[{kind:'activate',label:'Thử lại'}]]));
  const calls=[], records=[];
  const device={
    begin:async()=>calls.push('begin'),
    operatorStage:async({expected,sequence,total})=>{
      calls.push('stage:'+expected.stage);assert.equal(total,plan.length);
      return {observation:{run:identity.run,journey,sequence,stage:expected.stage,screen:expected.screen,
        mounted_route:expected.route,foreground_route_current:true,stage_overlay:expected.overlay,
        input_method:'NONE_OBSERVER_ONLY',talkback_acceptance:false,assertions_met:true},evidence:{engine_taps:1}};
    },
    finish:async()=>({cleanup:'PASS',videoClosed:true,collectorClosed:true,nativeContactsVerified:true}),
    appTarget:async()=>assert.fail('operator lane must not resolve or dispatch controls'),
  };
  const outcome=await runTalkBackJourney({device,identity,recipe,rescueId,operator:true,record:r=>records.push(r)});
  assert.equal(outcome.decision,'MACHINE_ORACLES_MET_VISUAL_REVIEW_REQUIRED');
  assert.equal(calls.length,plan.length+1);
  assert.equal(records.filter(r=>r.verdict==='OBSERVED').length,plan.length);
  assert(records.every(r=>r.verdict!=='OBSERVED'||r.operator));
});

test('operator stage failure becomes a case failure while cleanup still runs', async () => {
  const journey='TB-NOTIFICATIONS', rescueId='rescue-fixture', identity={run:'e2-op2',journey,rescueId};
  const plan=journeyPlan(journey,rescueId);
  const recipe=Object.fromEntries(plan.map((x,i)=>[x.stage,i?[{kind:'activate',label:'Thử lại'}]:[]]));
  let finished=false;
  const device={begin:async()=>{},operatorStage:async()=>{throw new Error('Operator stage evidence insufficient: no touch');},
    finish:async()=>{finished=true;return {cleanup:'PASS'};}};
  const outcome=await runTalkBackJourney({device,identity,recipe,rescueId,operator:true,record:()=>{}});
  assert.equal(outcome.decision,'FAIL_HARNESS_PENDING_TRIAGE');
  assert.match(outcome.firstFailure,/no touch/);
  assert(finished);
});
