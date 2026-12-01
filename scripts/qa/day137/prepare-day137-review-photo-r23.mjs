import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash}from'node:crypto';import{spawnSync}from'node:child_process';
const root=path.resolve(import.meta.dirname,'../../..'),out=path.join(root,'output-evidence/security/day137/d137-review-photo-controls-20261005-r23');assert(!fs.existsSync(out),'IMMUTABLE_RUN');fs.mkdirSync(out,{recursive:true});
const ref=p=>{const b=fs.readFileSync(path.join(root,p));return{path:p,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')};};const write=(n,v)=>fs.writeFileSync(path.join(out,n),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const source=JSON.parse(fs.readFileSync(path.join(root,'output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json'),'utf8'));source.files.forEach(f=>assert.deepEqual(ref(f.path),f));
const command=[process.execPath,'--import','tsx','--test','scripts/day137-review-photo-boundary-r23.test.ts','scripts/day137-review-photo-sdk-preflight-r23.test.ts'];
const startedAt=new Date().toISOString(),tests=spawnSync(command[0],command.slice(1),{cwd:path.join(root,'backend'),encoding:'utf8',timeout:60000});
fs.writeFileSync(path.join(out,'tests.stdout.log'),tests.stdout??'',{flag:'wx'});fs.writeFileSync(path.join(out,'tests.stderr.log'),tests.stderr??'',{flag:'wx'});assert.equal(tests.status,0,'SDK_NATIVE_SHAPE_PREFLIGHT');
write('contract.json',{schemaVersion:1,runId:'d137-review-photo-20261005-r23',sourceFingerprint:source.sourceFingerprint,
  rows:JSON.parse(fs.readFileSync(path.join(root,'output-evidence/security/day137/d137-private-media-20261005-r20/remaining-queue.json'))).rows.filter(r=>r.path==='/vets/:vetId/reviews/photos'),
  requiredOracles:['native full5field DTO and caller/vet binding','independent28table SQL equal','live Redis caller session active','four real production SDK uploads with upsert=false','four authenticated SDK byte downloads SHA/count equal input','exact batch delete and bounded owned Vet prefix list empty'],
  fixture:ref('output-evidence/security/day137/d137-local-private-20261005-r20/fixture.png'),
  refs:['backend/scripts/day137-review-photo-proof-r23.ts','backend/scripts/day137-review-photo-boundary-r23.ts','backend/scripts/day137-review-photo-budget-r23.mjs','scripts/qa/day137/Invoke-Day137ReviewPhoto-r23.ps1'].map(ref),
  fullDay137Acceptance:false,metadataDiffVerified:false,metadataReason:'No control-plane or metadata mutations permitted by fetch allowlist; this slice does not claim before/after bucket metadata readback'});
write('envelope.json',{day:137,runtimeCallsMax:50,runtimeMinutesMax:30,cleanupReserveMinutes:5,cloudCallsMax:10,cloudCleanupReserve:2,modelEvaluationCallsMax:0,correctionsPerFailureClassMax:1,oldEnvelopesReset:false,
  scope:'five native Vet review photo roles; only four generated synthetic images in fresh owned Vet UUID folder on existing configured bucket',
  authority:'existing user authorization project qeoowayxfqyhfcgnrfnv synthetic image fixtures and exact owned cleanup; no remote Auth fixtures',
  prohibited:['production edits','bucket/policy/control-plane mutation','existing objects','remote account changes'],rollback:'delete only exact successful upsert=false upload keys and verify empty own folder; local SQL/Redis disposable cleanup'});
write('preflight.json',{verdict:'PASS_FOUR_LOCAL_GUARD_SDK_CHECKS_NOT_CLOUD_ACCEPTANCE',command,startedAt,endedAt:new Date().toISOString(),exit:tests.status,cloudCalls:0,fullDay137Acceptance:false});
console.log(JSON.stringify({localTestsExit:0,plannedNativeCases:5,maxCloudCalls:10}));
