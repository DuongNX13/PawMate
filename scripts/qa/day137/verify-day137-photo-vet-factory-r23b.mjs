import fs from 'node:fs';import path from'node:path';import assert from'node:assert/strict';import{spawnSync}from'node:child_process';import{createHash}from'node:crypto';
const root=path.resolve(import.meta.dirname,'../../..'),out=path.join(root,'output-evidence/security/day137/d137-review-photo-controls-20261005-r23');
const command=[process.execPath,'--import','tsx','--test','scripts/day137-review-photo-vet-factory-r23b.test.ts'],results=[];
for(const [label,flag]of [['vet-factory-red','1'],['vet-factory-green','0']]){const startedAt=new Date().toISOString(),r=spawnSync(command[0],command.slice(1),{cwd:path.join(root,'backend'),encoding:'utf8',timeout:60000,env:{...process.env,DAY137_PHOTO_VET_COUNTERFACTUAL:flag}});
  for(const[k,v]of [['stdout',r.stdout],['stderr',r.stderr]])fs.writeFileSync(path.join(out,label+'.'+k+'.log'),v??'',{flag:'wx'});
  results.push({label,command,startedAt,endedAt:new Date().toISOString(),exit:r.status});}
assert.equal(results[0].exit,1);assert.equal(results[1].exit,0);
const refs=['backend/scripts/day137-review-photo-vet-factory-r23b.ts','backend/scripts/day137-review-photo-vet-factory-r23b.test.ts'].map(p=>{const b=fs.readFileSync(path.join(root,p));return{path:p,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')};});
fs.writeFileSync(path.join(out,'vet-factory-regression.json'),JSON.stringify({verdict:'PASS_REAL_ASSET_READ_RED_GREEN_NOT_PROVIDER_PROOF',redExit:1,greenExit:0,results,refs},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({redExit:1,greenExit:0,cloudCalls:0}));
