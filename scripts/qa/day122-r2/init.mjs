import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {responsiveInventory} from '../day122/entry.mjs';
export const OUT='output-evidence/ui-v033-v034-runtime/day-122/host-20261020-r2';
export const abs=p=>path.join(ROOT,OUT,p);
export const save=(name,value)=>fs.writeFileSync(abs(name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
if(process.argv[2]==='init-host122') {
 assert(!fs.existsSync(abs('')),'Fresh successor required');
 const source=inventory();
 assert.equal(fingerprint(source),read('docs/management/gates/D121-EXIT-20261020.json').source_fingerprint);
 assert.equal(read('output-evidence/ui-v033-v034-runtime/day-122/run-20261020-r1/publication-validation.json').integrity,'PASS');
 fs.mkdirSync(abs(''),{recursive:true});
 save('baseline.json',{at:new Date().toISOString(),source,source_fingerprint:fingerprint(source),parent:ref('docs/management/gates/D122-EXIT-20261020.json'),scope:'TEST_ONLY_HOST_CAPTURE_SUCCESSOR',model_api_calls:0,max_correction_per_new_class:1,stop:['canary capture invalid after correction','fixture mismatch after correction','product defect','source drift','cleanup uncertainty'],deadline_minutes:45,production_writes:false,day123_started:false});
 const session={browser:'Android native emulator',target:'emulator-5556 API35',actor:'agent-local-fixture',tenant:'isolated-read-only-AVD',authorization:'User Day122 continuation; local TEST-only setup/capture/rollback',context_id:'native',identity_ttl_seconds:3600};
 const rows=[...responsiveInventory().map(r=>({id:r.id,title:r.family,basis:r.basis})),...['AUTH','HOME-PET','VET','HEALTH','NOTIFICATIONS','RESCUE','ADOPTION-CHAT'].map(s=>({id:`TB-${s}`,title:s,basis:'Day122 seven actual native journeys'}))];
 const plan={schema:'qe-campaign/v3',id:'pawmate-day122-host-r2',basis:'Day122 entry contract; r1 preserved as historical parent',session,contexts:[{...session,id:'native',session_group:'owned-native-emulator'}],requirements:[],budget:{limit:0,costs:{NATIVE_READ:0}},cases:rows.map(r=>({...r,in_scope:true,risk:4,dependencies:[],assertions:[{id:'native-visual',oracle:r.id.startsWith('TB-')?'Actual service-bound focus/action/state/video journey':'Native dimensions/insets, runtime/scroll and reviewed actual checkpoint image'}],actions:[{id:'inspect',description:'Inspect exact case runtime and native capture; setup owned by agent',operation:'NATIVE_READ',write:false,human_required:false,requires:[],assertions:['native-visual'],context_id:'native',capability:'NativeCheckpoint',resource:'owned-api35',requirements:[],phase:'OBSERVE'}]}))};
 save('campaign-plan.json',plan);
 const stdout=execFileSync('C:/Users/duongnx/AppData/Local/Programs/Python/Python312/python.exe',['-B','-X','utf8','C:/Users/duongnx/.codex/skills/testing-qe/scripts/qe-run.py','init','--root',abs('campaign'),'--plan',abs('campaign-plan.json')],{encoding:'utf8',maxBuffer:4e6});
 save('campaign-init.json',{exit_code:0,stdout});console.log(JSON.stringify({source:source.length,cases:rows.length,root:OUT}));
}
