import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {ROOT,ref} from '../day113/reconcile.mjs';
import {OUT,responsiveInventory,write} from './entry.mjs';
const ids=[...responsiveInventory().map(r=>({id:r.id,title:r.family,basis:r.basis})),...['AUTH','HOME-PET','VET','HEALTH','NOTIFICATIONS','RESCUE','ADOPTION-CHAT'].map(s=>({id:`TB-${s}`,title:`TalkBack ${s}`,basis:'Day122 roadmap seven critical native journeys'}))];
const root=path.join(ROOT,OUT,'campaign');
const py='C:/Users/duongnx/AppData/Local/Programs/Python/Python312/python.exe';
const cli='C:/Users/duongnx/.codex/skills/testing-qe/scripts/qe-run.py';
if(process.argv[2]==='init-campaign122'){
  const plan={schema:'qe-campaign/v2',id:'pawmate-day122-20261020-r1',basis:'docs/qa/day122/DAY122_ENTRY_CONTRACT.md',session:{browser:'Android native emulator',target:'emulator-5556 API35',actor:'agent-local-fixture',tenant:'isolated-read-only-AVD',authorization:'User Day122 and continuation request; TEST only, no production writes',identity_ttl_seconds:300},budget:{limit:0,costs:{UI_READ:0}},cases:ids.map(r=>({...r,in_scope:true,risk:r.id.startsWith('TB-')?5:4,e2e:false,requires_cleanup:false,dependencies:[],assertions:[{id:'native-runtime',oracle:r.id.startsWith('TB-')?'Actual bound TalkBack, focus and action outcome with reviewed video':'Native dimensions/insets, overflow-free scroll and original-resolution visual review'}],actions:[{id:'inspect',description:'Run native test and inspect retained artifacts; no live cloud data',operation:'UI_READ',write:false,human_required:false,requires:[],assertions:['native-runtime']}]}))};
  write('campaign-plan.json',plan);
  const stdout=execFileSync(py,['-B','-X','utf8',cli,'init','--root',root,'--plan',path.join(ROOT,OUT,'campaign-plan.json')],{encoding:'utf8'});
  write('campaign-init-receipt.json',{at:new Date().toISOString(),exit_code:0,stdout,plan:ref(`${OUT}/campaign-plan.json`),limit:'No model/API calls; all observations cost0'});
  console.log(stdout);
}
