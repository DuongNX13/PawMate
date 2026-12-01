import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {prepareCaseEvidence} from './talkback-device.mjs';
import {projectOwner} from './publish-talkback-device-owner.mjs';
import {correlatedFocus,deviceTree,discoverAppTarget,exactEngineTap,exactNativeTarget} from './talkback-native-evidence.mjs';
import {talkBackRecipes} from './talkback-journey-recipes.mjs';
import {remainingTalkBack, validateRecipe} from './talkback-journey-runner.mjs';

const identity={run:'closure-test',journey:'TB-AUTH',pid:11,lower:100};
const app='com.pawmate.pawmate_mobile';
const node=(bounds,hint,win=1,focus='true')=>`<node package="${app}" enabled="true" visible="true" class="android.widget.EditText" clickable="true" hint="${hint}" accessibility-focused="${focus}" focused="true" window-id="${win}" bounds="${bounds}"></node>`;
const xml=(focus='true',position='[0,10][200,100]',ime=false)=>
  `<hierarchy run-id="closure-test" case-id="TB-AUTH" capture-start-uptime-ms="200"><windows><window id="1" type="1" layer="1">${node(position,'Email',1,focus)}</window>${ime?'<window id="9" type="2" layer="2" bounds="[0,500][1080,900]"></window>':''}</windows></hierarchy>`;
const event={stage:'EVENT',type:'TYPE_VIEW_ACCESSIBILITY_FOCUSED',run_id:'closure-test',case_id:'TB-AUTH',pid:11,
  event_time:153,package:app,source:{class:'android.widget.EditText',window_id:1,bounds:'[0,10][200,100]'}};
const tree = source=>deviceTree(source,identity.run,identity.journey);
test('native XML + exact accessibility event must agree (input-focus alone rejected)',()=>{
  assert.equal(correlatedFocus(tree(xml()),[event],identity).label,'Email');
  assert.equal(correlatedFocus(tree(xml('false')),[event],identity),null);
  assert.equal(correlatedFocus(tree(xml()),[{...event,event_time:40}],identity),null);
  assert.equal(correlatedFocus(tree(xml()),[{...event,run_id:'other-run'}],identity),null);
});
test('IME masks behind-keyboard controls and truncated XML is rejected',()=>{
  assert(exactNativeTarget(tree(xml()),{packageName:app,labels:['Email']}));
  assert.equal(exactNativeTarget(tree(xml('true','[0,460][200,600]',true)),{packageName:app,labels:['Email']}),null);
  assert.throws(()=>tree(xml().slice(0,-5)),/Incomplete/);
});
test('a known off-screen control only permits a focus search in the foreground window',()=>{
  const page=tree(xml().replace('id="1" type','id="1" active="true" type'));
  const candidate=discoverAppTarget(page,['Xem danh sách đánh giá'],app);
  assert.equal(candidate.offscreen,true);
  assert.equal(candidate.window,1);
  assert.equal(candidate.node,undefined);
  assert.throws(()=>discoverAppTarget(tree(xml()),['Xem danh sách đánh giá'],app),/foreground/);
});
test('semantics action must have exact request identity and lie inside device interval',()=>{
  const target={nodeId:13,label:'Email'};
  const e={run:identity.run,case_id:identity.journey,pid:11,device_wall_ms:1100,type:'ENGINE_SEMANTICS_TAP',node_id:13,supports_tap:true};
  const i={...identity,target,start:1000,end:1200};
  assert.equal(exactEngineTap([e],i),e);
  assert.equal(exactEngineTap([{...e,device_wall_ms:800}],i),null);
  assert.throws(()=>exactEngineTap([{...e,node_id:12}],i),/different control/);
  assert.throws(()=>exactEngineTap([{...e,pid:77}],i),/Wrong engine action identity/);
});
test('production-stage table maps all six existing contract journeys without direct-input operations',()=>{
  assert.deepEqual(Object.keys(talkBackRecipes),remainingTalkBack);
  assert.equal(remainingTalkBack.flatMap(id=>validateRecipe(id,'fixture',talkBackRecipes[id])).length,38);
});
test('host plan leaves the exclusive launch identity path available',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'d122-case-plan-'));
  const at=path.join(dir,'TB-AUTH');
  t.after(()=>{
    for(const f of ['case-plan.json','identity.json']) if(fs.existsSync(path.join(at,f)))fs.unlinkSync(path.join(at,f));
    fs.rmdirSync(at);fs.rmdirSync(dir);
  });
  prepareCaseEvidence(at,identity);
  fs.writeFileSync(path.join(at,'identity.json'),JSON.stringify({...identity,font_scale:2}),{flag:'wx'});
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(at,'case-plan.json'),'utf8')),identity);
});
test('only the identical live emulator can be projected for frozen recorder and driver',()=>{
  const run='closure-e3-20261120-fixture';
  const clone=`D:/mp/PawMate/_scratch/${run}-avd/PawMate_API_35.avd`;
  const owner={pid:1,parent_pid:2,serial:'emulator-5556',command_line:'exact',
    creation_date:'2026-11-20T01:00:00.0000000Z',executable:'C:/SDK/emulator.exe',
    args:['-read-only','-no-snapshot-save','-datadir',clone],config:clone+'/config.ini'};
  assert.equal(projectOwner(owner,{...owner},run).run_id,run);
  assert.throws(()=>projectOwner(owner,{...owner,creation_date:'different'},run));
  assert.throws(()=>projectOwner(owner,{...owner,parent_pid:3},run));
  assert.throws(()=>projectOwner(owner,{...owner},'closure-e3-20261120-other'));
});
