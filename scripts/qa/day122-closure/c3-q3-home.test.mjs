import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { collectorTerminalBudget, compose, requireClick, requireEngineTap, verifyQ3Contacts } from './c3-q3-home.mjs';

test('CLI dynamically loads a child importing its oracle without circular top-level await',()=>{
  const cli=fileURLToPath(new URL('./c3-q3-home.mjs',import.meta.url));
  const result=spawnSync(process.execPath,[cli,'--load-probe'],{encoding:'utf8',timeout:4000});
  assert.equal(result.status,0,result.stderr);
  assert.equal(result.stdout.trim(),'C3_MODULE_EVALUATED_WITHOUT_DEVICE');
});

test('exact runtime composition parses and retains all three independent acceptance signals', () => {
  const run='c3-q3-home-20261120';
  assert.throws(()=>compose(run,run),'old run ID must be rejected before device');
  const source=compose(run,'closure-'+run);
  const check=spawnSync(process.execPath,['--input-type=module','--check'],{input:source,encoding:'utf8'});
  assert.equal(check.status,0,check.stderr);
  for(const anchor of ['verifyQ3Contacts(stdout','if(click)requireClick','await query(3',
    'admitOperatorWindow','MACHINE_ORACLES_MET_VISUAL_REVIEW_REQUIRED',
    'const runId="closure-c3-q3-home-20261120";']) assert(source.includes(anchor),anchor);
});

test('click requires one matching Android accessibility event, not just input or navigation', () => {
  const spec={run:'r',caseId:'TB-HOME-PET',pid:42,pkg:'p',label:'Bắp',window:4,start:500,end:700};
  const e={stage:'EVENT',run_id:'r',case_id:spec.caseId,pid:42,package:'p',type:'TYPE_VIEW_CLICKED',
    event_time:600,source:{window_id:4,label:'Bắp'.normalize('NFD')}};
  assert.equal(requireClick([e],spec),e);
  for(const bad of [[],[e,e],[{...e,pid:43}],[{...e,run_id:'old'}],[{...e,event_time:499}],
    [{...e,type:'TYPE_VIEW_FOCUSED'}],[{...e,source:{...e.source,window_id:5}}]]){
    assert.throws(()=>requireClick(bad,spec),/Exactly one/);
  }
});

test('every known kernel contact is on the correct node, paired, and in a dispatched window', () => {
  const n='/dev/input/event2';
  const line=(ms,end,node=n)=>`[  2.${String(ms*1000).padStart(6,'0')}] ${node}: EV_ABS ABS_MT_TRACKING_ID ${end?'ffffffff':'00000011'}`;
  const events=[line(10,false),line(75,true),line(300,false),line(365,true),line(455,false),line(520,true)];
  const actions=[{id:'focus',kind:'tap',before:2000,after:2090},
    {id:'activate',kind:'double-tap',before:2290,after:2530}];
  assert.deepEqual(verifyQ3Contacts(events.join('\n'),actions,n),{actions:2,transitions:6,node:n});
  for(const wrong of [events.slice(0,2),[...events,line(700,false)],
    [line(10,false,'/dev/input/event1'),...events.slice(1)],
    [line(10,true),...events.slice(1)], [line(100,false),...events.slice(1)], [...events,'SYN_DROPPED']]){
    assert.throws(()=>verifyQ3Contacts(wrong.join('\n'),actions,n));
  }
});

test('engine witness must be an observed action, from the app on the same route and Android clock',()=>{
  const opt={run:'closure-qa',pid:92,label:'Back',route:'/pets/bap',start:1000,end:2000};
  const e={type:'ENGINE_SEMANTICS_TAP',run:opt.run,case_id:'TB-HOME-PET',pid:92,device_wall_ms:1500,
    label:'',tooltip:'Back',node_id:9,view_id:0,supports_tap:true,route_before:'/pets/bap'};
  assert.equal(requireEngineTap([e],opt),e);
  for(const bad of [[],[e,e],[{...e,run:'prior'}],[{...e,pid:93}],[{...e,device_wall_ms:999}],
    [{...e,supports_tap:false}],[{...e,route_before:'/pets'}],[{...e,tooltip:'Home'}],
    [{...e,type:'TYPE_VIEW_ACCESSIBILITY_FOCUSED'}]]) assert.throws(()=>requireEngineTap(bad,opt));
});

test('witness executor parses and requires both observed engine taps without substituting widget actions',()=>{
  const run='c3-q3-home-20261120-c3';
  const source=compose(run,'closure-'+run);
  const check=spawnSync(process.execPath,['--input-type=module','--check'],{input:source,encoding:'utf8'});
  assert.equal(check.status,0,check.stderr);
  assert(source.includes('witness.length,2')&&source.includes('if(click)requireEngineTap'));
  assert(!source.includes('input tap')&&!source.includes('ACTION_CLICK'));
});

test('fast gestures cannot time out before the configured capture ends or consume the observer reserve',()=>{
  const preClosure={now:45_000,latestCaptureEnd:152_861,observerEnd:206_984};
  assert(preClosure.now+100_000<preClosure.latestCaptureEnd,'old relative timeout is red');
  const end=preClosure.now+collectorTerminalBudget(preClosure);
  assert(end>preClosure.latestCaptureEnd&&end<=preClosure.observerEnd-25_000);
  assert.throws(()=>collectorTerminalBudget({...preClosure,now:183_000}),/reserve/);
  const run='c3-q3-home-20261120-c4';
  const check=spawnSync(process.execPath,['--input-type=module','--check'],{input:compose(run,'closure-'+run),encoding:'utf8'});
  assert.equal(check.status,0,check.stderr);
});
