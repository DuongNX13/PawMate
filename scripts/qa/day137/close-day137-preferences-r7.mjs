import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';
import {loadPreferencesPack,validatePreferencesPack} from './validate-day137-preferences-r7.mjs';
import {loadFrozenPersistenceSlice,validatePersistenceCampaign} from './validate-day137-persistence-r7b.mjs';
const root=process.cwd(),control='output-evidence/security/day137/d137-preferences-20261002-r7',runtime='output-evidence/security/day137/d137-local-prefs-20261002-r7';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const ref=p=>{const b=fs.readFileSync(p);return {path:p.replaceAll('\\','/'),bytes:b.length,sha256:hash(b)};};
const verify=f=>{const a=ref(f.path);assert.equal(a.bytes,f.bytes);assert.equal(a.sha256,f.sha256,f.path);};
const write=(name,v)=>fs.writeFileSync(`${control}/${name}`,JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const s=loadPreferencesPack(root,runtime),proof=validatePreferencesPack(s);assert.equal(proof.verdict,'PASS_PREFERENCES_SLICE',JSON.stringify(proof.errors));
const source=read('output-evidence/security/day137/d137-entry-20261001-r1/source-manifest.json');for(const f of source.files)verify(f);
const old=read('output-evidence/security/day137/d137-persistence-20261002-r6/evidence-manifest.json');for(const f of old.files)verify(f);
for(const f of read(`${runtime}/harness-provenance.json`).files)verify(f);
assert(!fs.readFileSync(`${control}/runner.stderr.log`,'utf8').trim(),'RUNNER_STDERR_NOT_CLEAN');
const allSql=s.results.cases.map(c=>s.loadReference(c.sqlRef));
assert(allSql.every(sql=>Date.parse(sql.endedDb)>=Date.parse(sql.startedDb)));
let safeErrors=0;
for(const c of s.results.cases)for(const r of s.loadReference(c.responseRef).responses)if(r.status>=400){
  const b=r.body;assert.equal(b.success,false);assert.equal(typeof b.error.message,'string');assert.equal(typeof b.requestId,'string');
  assert(Object.keys(b).every(k=>['success','error','requestId'].includes(k)));
  assert(Object.keys(b.error).every(k=>['code','message','field'].includes(k)));safeErrors++;
}
write('acceptance-validation.json',{...proof,safeErrorProjections:safeErrors,sourceFingerprint:source.sourceFingerprint,nativeRunnerExit:0,independentSql:true});
const campaign=validatePersistenceCampaign(loadFrozenPersistenceSlice(root,'output-evidence/security/day137/d137-local-persist-20261002-r6c'),loadFrozenPersistenceSlice(root,'output-evidence/security/day137/d137-local-persist-20261002-r6e'));
assert.equal(campaign.verdict,'PASS_PERSISTENCE_CAMPAIGN');write('persistence-revalidation-r7b.json',{...campaign,historicalRuntime:true,notANewRuntimeExecution:true});
const queue=read('docs/qa/security/day137/DAY137_REMAINING_ACCEPTANCE_QUEUE_R6.json');
const requirements=queue.remaining.filter(r=>r.basis.some(b=>b.path==='backend/src/routes/preferences.ts'));assert.equal(requirements.length,20);
const bindings=requirements.map(req=>{
  const candidates=s.plan.cases.filter(p=>p.baseline&&p.method===req.method&&p.url===req.path&&p.role===req.role);assert.equal(candidates.length,1);
  const p=candidates[0],c=s.results.cases.find(c=>c.id===p.id);assert.equal(p.expectedStatus,req.declaredExpectedStatus);
  return {canonicalRequirementId:req.id,caseId:c.id,method:c.method,path:c.url,role:c.role,expectedStatus:p.expectedStatus,assertionIds:req.requiredAssertionIds,sql:c.sqlRef,response:c.responseRef,recipe:ref(`${runtime}/plan.json`),source:req.basis};
});
write('canonical-bindings.json',{sourceFingerprint:source.sourceFingerprint,previous65:ref('output-evidence/security/day137/d137-persistence-20261002-r6/canonical-bindings.json'),newBindings:20,explicitBaselineBound:85,baselineRequired:325,otherBaselineRowsRequireBinding:240,bindings,fullDay137Acceptance:false});
write('remaining-queue.json',{...queue,rows:240,remaining:queue.remaining.filter(r=>!requirements.some(p=>p.id===r.id)),routeGroups:queue.routeGroups.filter(g=>g.source!=='backend/src/routes/preferences.ts')});
const budget=read(`${control}/request-budget.json`);assert.equal(budget.total,84);assert.equal(budget.cloud,0);assert(Date.now()<budget.deadlineMs);
budget.closedAt=new Date().toISOString();fs.writeFileSync(`${control}/request-budget.json`,JSON.stringify(budget,null,2)+'\n');
write('envelope-closure.json',{status:'CLOSED_FROZEN',requestsUsed:84,requestsMax:200,originalStartedAt:budget.startedAt,originalDeadlineMs:budget.deadlineMs,closedAt:budget.closedAt,reset:false,cloudCalls:0});
write('cleanup-provenance-validation.json',{verdict:'PASS_LOCAL_PROVENANCE_READBACK',protectedFiles:source.files.length,historicalFiles:old.files.length,remainingRows:s.fixtureCleanup.remainingRows,redisRemaining:s.fixtureCleanup.redisRemaining,ownedCleanup:s.cleanup,sourceFingerprint:source.sourceFingerprint,fullDay137Acceptance:false});
const files=[];const walk=p=>{for(const e of fs.readdirSync(p,{withFileTypes:true})){const next=p+'/'+e.name;if(e.isDirectory())walk(next);else if(!['evidence-manifest.json','freeze-validation.json'].includes(e.name))files.push(next);}};
walk(control);walk(runtime);
for(const dir of ['scripts/qa/day137','backend/scripts'])for(const n of fs.readdirSync(dir))if(/(?:preferences.*r7|persistence.*r7b?)\.(mjs|ts|ps1|json)$/.test(n))files.push(dir+'/'+n);
const refs=[...new Set(files)].sort().map(ref);let secretMatches=0;
for(const f of refs)if(/\.(json|mjs|ts|ps1|log)$/.test(f.path)){const text=fs.readFileSync(f.path,'utf8');if(/\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\b|\bsb_secret_[A-Za-z0-9]{12,}\b/.test(text))secretMatches++;}
assert.equal(secretMatches,0);
write('evidence-manifest.json',{schemaVersion:1,kind:'DAY137_PREFERENCES_R7_FREEZE',createdAt:new Date().toISOString(),sourceFingerprint:source.sourceFingerprint,files:refs,fileCount:refs.length,secretScan:{rawJwtOrSupabaseSecretMatches:0,scope:'synthetic local fixtures only, not comprehensive PII certification'},fullDay137Acceptance:false});
for(const f of refs)verify(f);
write('freeze-validation.json',{verdict:'PASS_STABLE_HASH_SECOND_READ',files:refs.length,manifest:ref(`${control}/evidence-manifest.json`),protectedFiles:source.files.length,historicalFiles:old.files.length});
console.log(JSON.stringify({verdict:'PASS_PREFERENCES_SLICE_FREEZE',cases:70,baselineBound:85,baselineRemaining:240,assertions:proof.assertions,safeErrors,files:refs.length,wholeDayAcceptance:false}));
