import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {openPrivateGuard,LIMITS} from './guard.mjs';
import {createPrivateFixture,fixtureKeys,runPrivateProducer,cleanupPrivateObjects,safeFailure} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/private-producer.mjs';
import {createPrivateRuntime,cleanupPrivateRuntime} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/private-runtime.mjs';
import {makeProviderPng} from '../../../../backend/scripts/day137-provider-fixture.mjs';
import {buildApp} from '../../../../backend/src/app';
import {loadEnv} from '../../../../backend/src/config/env';
import {createSupabaseRescueMediaStorage} from '../../../../backend/src/infrastructure/rescue-media-storage';
import {buildDay137ProductionConfig,validateDay137EffectiveConfigs} from '../../../../backend/scripts/day137-bootstrap-r20';

type Runtime=Omit<Awaited<ReturnType<typeof createPrivateRuntime>>,'failure'|'cases'> & {
  failure:string|null;cases:Array<{id:string;verdict:string}>;save():void;
};
async function main() {
const root=path.resolve(__dirname,'../../../..'),out=process.env.DAY137_PRIVATE_OUT!;
assert(out&&path.isAbsolute(out));
const base='output-evidence/security/day137/d137-full-closure-20261007';
assert(path.resolve(out).startsWith(path.join(root,base)+path.sep));
const evidence=path.join(root,base,'final-campaign-preflight-20261009/product-missing-object-20261012');
const hash=(b:Buffer|string)=>createHash('sha256').update(b).digest('hex');
const read=(p:string)=>JSON.parse(fs.readFileSync(p,'utf8'));
const write=(n:string,v:unknown)=>fs.writeFileSync(path.join(out,n),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const source=read(path.join(evidence,'source-candidate-9.json'));
for(const r of source.files){const b=fs.readFileSync(path.join(root,r.path));assert.equal(b.length,r.bytes);assert.equal(hash(b),r.sha256,'SOURCE_DRIFT');}
const harness=read(path.join(evidence,'harness-final.json'));
for(const r of harness.files){const b=fs.readFileSync(path.join(root,r.path));assert.equal(hash(b),r.sha256,'HARNESS_DRIFT');}
const review=read(path.join(evidence,'preflight-review-approval.json'));
assert.equal(review.verdict,'NO_MATERIAL_FINDINGS');assert(review.independent&&review.freshContext);
assert.equal(review.sourceFingerprint,source.sourceFingerprint);assert.equal(review.harnessFingerprint,harness.harnessFingerprint);
assert.equal(hash(fs.readFileSync(path.join(root,review.report.path))),review.report.sha256);
const original=makeProviderPng(),runId=path.basename(out),f=createPrivateFixture(runId,original);
write('planned-private-fixture.json',f);write('source.json',source);write('harness.json',harness);
const contract={schemaVersion:1,runId,origin:f.origin,authority:'latest-human-Day137-completion',syntheticOnly:false,limits:LIMITS,sourceFingerprint:source.sourceFingerprint,harnessFingerprint:harness.harnessFingerprint,owned:{auth:[],objects:fixtureKeys(f).map(k=>({...k,lane:'private',runId}))}};
write('contract.json',contract);
const guard=openPrivateGuard({contract,journal:path.join(out,'parent.jsonl')});
write('clock-start.json',{startedAt:new Date(guard.snapshot().deadline-120*60000).toISOString(),deadline:new Date(guard.snapshot().deadline).toISOString()});
// Credentials are read only after exact ownership, source and review preflight.
const config=buildDay137ProductionConfig(loadEnv(),process.env.DATABASE_URL!,process.env.REDIS_URL!);
validateDay137EffectiveConfigs({private:config});
let x:Runtime|undefined,failure:unknown,cleanupFailure:unknown;
try {
 x=await createPrivateRuntime({root,out,guard,original,f,sourceFingerprint:source.sourceFingerprint,producerHash:hash(fs.readFileSync(__filename)),harnessFingerprint:harness.harnessFingerprint,db:process.env.DATABASE_URL!,redisUrl:process.env.REDIS_URL!,config,deps:{buildApp,createSupabaseRescueMediaStorage},dispatch:globalThis.fetch}) as unknown as Runtime;
 await runPrivateProducer(x);
}catch(error){failure=error;write('first-failure.json',safeFailure(error));if(x){x.failure='PRIVATE_COMPLETION_FAILED';x.save();}guard.fail('PRIVATE_COMPLETION_FAILED');}
finally {
 if(x){try{await cleanupPrivateObjects(x,Boolean(failure));}catch(error){cleanupFailure=error;write('remote-cleanup-failure.json',safeFailure(error));}
  try{await cleanupPrivateRuntime(x);}catch(error){cleanupFailure=error;write('local-cleanup-failure.json',safeFailure(error));}}
 const state=guard.close();write('guard-final.json',state);
 if(!failure&&!cleanupFailure&&x){assert.equal(x.cases.length,13);assert.equal(x.failure,null);assert(x.cases.every(c=>c.verdict==='PASS_NATIVE_RAW_PREDICATES_PENDING_BINDING'));write('private-validation.json',{verdict:'PASS_THIRTEEN_NATIVE_PRIVATE_PREDICATES',runId,sourceFingerprint:source.sourceFingerprint,harnessFingerprint:harness.harnessFingerprint,caseIds:x.cases.map(c=>c.id),cloudCalls:state.counts.cloud,apiCalls:state.counts.runtime,fullDay137Acceptance:false});}
}
if(failure||cleanupFailure)process.exitCode=1;
}
main().catch(()=>{console.error('PRIVATE_ENTRY_PREFLIGHT_OR_TERMINAL_FAILURE');process.exitCode=1;});
