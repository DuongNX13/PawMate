// Test-only final entrypoint: preparation loads no provider credentials or SDK.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {collectRecoveryOwnership,createRecoveryTransport,recoverOwnedResources,assertCampaignDeadline} from './recovery.mjs';
import {prepareCandidate,activate,openCampaign} from './contract.mjs';
import {createCampaignDispatch,bindApiRuntime} from './dispatch.mjs';
import {runApiProducer} from './provider-photo-recipe.mjs';
import {createApiRuntime,closeApiRuntime,cleanApiData} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-api-runtime.mjs';
import {createPrivateRuntime,cleanupPrivateRuntime} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/private-runtime.mjs';
import {runPrivateProducer,cleanupPrivateObjects,safeFailure} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/private-producer.mjs';
import {ORIGIN,digest} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-plan.mjs';
import {makeProviderPng} from '../../../../backend/scripts/day137-provider-fixture.mjs';
import {sanitizeRescueMedia} from '../../../../backend/src/infrastructure/rescue-media-sanitizer';

const root=path.resolve(__dirname,'../../../..'),out=process.env.DAY137_FINAL_OUT!;
const mode=process.env.DAY137_FINAL_MODE!;
assert(out&&path.isAbsolute(out),'ABSOLUTE_OUTPUT_REQUIRED');
assert(['synthetic','native'].includes(mode),'EXPLICIT_MODE');
const original=makeProviderPng(),derivative=sanitizeRescueMedia({bytes:original,declaredMimeType:'image/png'}).bytes;
const photo=fs.readFileSync(path.join(root,'output-evidence/security/day137/d137-local-private-20261005-r20/fixture.png'));
assert.equal(digest(photo),'502710ef2d0517db28cbe203db1d31d78e503fce0b02f1147ee7e658b11f4fe0');
const bytes={original,derivative,photo};
type PrivateRuntime=Omit<Awaited<ReturnType<typeof createPrivateRuntime>>,'failure'> & {failure:string|null;write(n:string,v:unknown):void;save():void;transport:{journal():unknown[]}};

async function dependencies() {
  const [{buildApp},{loadEnv,resolveAuthJwtConfig},{buildTestConfig},bootstrap,photoFactory,auth,storage,cleanup,photoCleanup]=await Promise.all([
    import('../../../../backend/src/app'),import('../../../../backend/src/config/env'),
    import('../../../../backend/tests/helpers/rescue-read-fixtures'),import('../../../../backend/scripts/day137-bootstrap-r20'),
    import('../../../../backend/scripts/day137-review-photo-vet-factory-r27'),import('../../../../backend/src/integrations/supabase-auth-gateway'),
    import('../../../../backend/src/infrastructure/rescue-media-storage'),import('../../../../backend/scripts/day137-provider-cleanup-r26.mjs'),
    import('../../../../backend/scripts/day137-review-photo-boundary-r27')]);
  const provider=mode==='native'?loadEnv():{...buildTestConfig(),supabaseUrl:ORIGIN,supabaseAnonKey:'synthetic-anon-not-credential',supabaseServiceRoleKey:'synthetic-service-not-credential',supabaseBuckets:{avatars:'avatars',petPhotos:'pet-photos',posts:'posts',reviewPhotos:'review-photos',rescueMediaStaging:'rescue-media-staging',rescueMediaPublic:'rescue-media-public',adoptionChatMediaPrivate:'adoption-chat-media-private'}};
  const config=bootstrap.buildDay137ProductionConfig(provider,process.env.DATABASE_URL!,process.env.REDIS_URL!);
  assert.equal(config.supabaseUrl?.replace(/\/$/,''),ORIGIN,'CONFIG_PROJECT');
  bootstrap.validateDay137EffectiveConfigs({final:config});
  return {config,deps:{buildApp,resolveAuthJwtConfig,createDay137PhotoVetService:photoFactory.createDay137PhotoVetService,createSupabaseEmailVerificationGateway:auth.createSupabaseEmailVerificationGateway,createSupabaseRescueMediaStorage:storage.createSupabaseRescueMediaStorage,cleanupOwnedProviderFixtures:cleanup.cleanupOwnedProviderFixtures,completePhotoCleanup:photoCleanup.completePhotoCleanup}};
}
function finishPrivate(local:ReturnType<typeof openCampaign>,x:PrivateRuntime) {
  const common={campaignRunId:local.contract.runId,sourceFingerprint:local.contract.sourceFingerprint,harnessFingerprint:local.contract.harnessFingerprint,syntheticOnly:local.guard.syntheticOnly,fullDay137Acceptance:false};
  const data=JSON.parse(fs.readFileSync(path.join(out,'fixture-cleanup.json'),'utf8'));
  const storage=JSON.parse(fs.readFileSync(path.join(out,'storage-cleanup.json'),'utf8'));
  assert.equal(data.remainingRows,0);assert.equal(data.redisRemaining,0);assert.equal(storage.remainingOwnedObjects,0);
  assert.equal(x.cases.length,13);assert.equal(x.failure,null);
  const ref=(n:string)=>{const b=fs.readFileSync(path.join(out,n));return {path:local.relative+'/'+n,bytes:b.length,sha256:digest(b)};};
  x.write('private-lane-acceptance.json',{...common,verdict:local.guard.syntheticOnly?'PASS_LOCAL_LANE_NOT_NATIVE':'PASS_THIRTEEN_NATIVE_PRIVATE_PREDICATES',casePacket:ref('result.json'),fixture:ref('fixture.json'),journal:ref('sdk-journal.json')});
  x.write('private-lane-cleanup.json',{...common,verdict:'PASS_EXACT_OWNED_CLEANUP_AND_PROVENANCE',providerCleanup:ref('storage-cleanup.json'),localCleanup:ref('fixture-cleanup.json')});
  local.guard.completeLane('private',{acceptance:'PASS',cleanup:'PASS',acceptanceRef:local.guard.syntheticOnly?undefined:ref('private-lane-acceptance.json'),cleanupRef:local.guard.syntheticOnly?undefined:ref('private-lane-cleanup.json')});
}
async function recover(local:ReturnType<typeof openCampaign>) {
  const read=(n:string)=>JSON.parse(fs.readFileSync(path.join(out,n),'utf8'));
  const stop=read('recover-stop-proof.json');
  for(const key of ['runId','sourceFingerprint','harnessFingerprint'])assert.equal(stop[key],local.contract[key],'RECOVERY_STOP_IDENTITY');
  assert.equal(stop.syntheticOnly,mode==='synthetic');assert.equal(stop.originalProducerGone,true);
  for(const ref of stop.commands) {
    const b=fs.readFileSync(path.join(root,ref.path));assert.equal(digest(b),ref.sha256);assert.equal(b.length,ref.bytes);
    const c=JSON.parse(b.toString('utf8'));assert.equal(path.resolve(c.executable),path.resolve(process.execPath));
    assert(c.args.includes(__filename)&&c.pid!==process.pid,'RECOVERY_COMMAND_BINDING');
    // The pinned helper has a native ESM/TLA CLI; never load it through TSX/CJS.
    const uri=pathToFileURL(path.join(root,'scripts/qa/day137/day137-local-command.mjs')).href;
    const script=`import {captureCommandIdentity} from ${JSON.stringify(uri)};console.log(JSON.stringify(captureCommandIdentity(${JSON.stringify(c.pid)},${JSON.stringify(c.executable)})));`;
    const live=JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',script],{cwd:root,encoding:'utf8',windowsHide:true,timeout:20000}));
    assert.equal(live,null,'RECOVERY_CHILD_STILL_RUNNING');
  }
  const state=local.guard.snapshot();assertCampaignDeadline(state,Date.now());
  const write=(n:string,v:unknown)=>fs.writeFileSync(path.join(out,n),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
  if(state.active===null){assert.deepEqual(state.pending,[]);write('remote-recovery.json',{verdict:'PASS_NO_ACTIVE_REMOTE_LANE',fullDay137Acceptance:false});return;}
  const lane=state.active;
  const journalName=lane==='private'?'sdk-journal.json':lane+'.jsonl';
  const p=path.join(out,journalName);let events:unknown[]=[];
  if(fs.existsSync(p)) {
    const text=fs.readFileSync(p,'utf8');assert(text.endsWith('\n'),'RECOVERY_TORN_JOURNAL');
    events=lane==='private'?JSON.parse(text):text.trim().split('\n').map(s=>JSON.parse(s));
  }
  const inventory=collectRecoveryOwnership({lane,plan:local.plan,fixture:local.fixture,events});write('recovery-ownership.json',inventory);
  // Original writer is proven gone; unresolved in-flight calls are failed,
  // counted calls, not retried ordinary actions or reclaimed budget.
  for(const pending of state.pending)local.guard.settle(pending.actionId,0);
  local.guard.fail('OUTER_PRODUCER_FAILURE');
  const {config}=await dependencies(),req=createRequire(path.join(root,'backend/package.json')),{createClient}=req('@supabase/supabase-js');
  const dispatch=createCampaignDispatch({mode,guard:local.guard,plan:local.plan,nativeFetch:globalThis.fetch});
  const fd=fs.openSync(path.join(out,'recovery-sdk.jsonl'),'wx');
  try {
    const persist=(e:unknown)=>{fs.writeSync(fd,JSON.stringify(e)+'\n');fs.fsyncSync(fd);};
    const fetch=createRecoveryTransport({guard:local.guard,inventory,dispatch:lane==='private'?dispatch.private:dispatch.api,persist});
    const sdk=createClient(ORIGIN,config.supabaseServiceRoleKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch}});
    const result=await recoverOwnedResources({inventory,sdk,fatalCheck:fetch.fatalCheck,persist:(v:unknown)=>fs.writeFileSync(path.join(out,'remote-recovery.json'),JSON.stringify(v,null,2)+'\n')});
    assert.equal(result.verdict,'PASS_EXACT_OWNED_REMOTE_RECOVERY','REMOTE_RECOVERY_INCOMPLETE');
    assertCampaignDeadline(local.guard.snapshot(),Date.now());
  }finally{fs.closeSync(fd);}
}
async function execute() {
  if(process.argv.includes('--prepare-candidate')) {prepareCandidate(root,out,bytes,mode);return;}
  if(process.argv.includes('--prepare')) {
    assert.equal(mode,'synthetic','NATIVE_REQUIRES_REVIEWED_CANDIDATE');
    prepareCandidate(root,out,bytes,mode);activate(root,out,mode);return;
  }
  if(process.argv.includes('--activate')) {
    activate(root,out,mode,{approvalPath:process.env.DAY137_FINAL_APPROVAL,reviewPath:process.env.DAY137_FINAL_REVIEW});return;
  }
  const local=openCampaign(root,out,bytes,mode),stage=process.argv.includes('--private')?'private':'provider-photo';
  if(process.argv.includes('--recover')){await recover(local);return;}
  const nativeFetch=globalThis.fetch,dispatch=createCampaignDispatch({mode,guard:local.guard,plan:local.plan,nativeFetch});
  let externalAttempts=0,failed=false;
  globalThis.fetch=async()=>{externalAttempts++;throw Error('UNBOUND_EXTERNAL_REQUEST');};
  const write=(n:string,v:unknown)=>fs.writeFileSync(path.join(out,n),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
  const mark={runId:local.contract.runId,stage,pid:process.pid,startedAt:new Date().toISOString(),parentStart:local.guard.snapshot().start};
  write(stage+'-entry-start.json',mark);
  let api:Awaited<ReturnType<typeof createApiRuntime>>|undefined,privateRuntime:PrivateRuntime|undefined;
  try {
    const {config,deps}=await dependencies();process.chdir(out);
    if(stage==='provider-photo') {
      assert.equal(local.guard.snapshot().active,'provider');
      api=await createApiRuntime({root,out,local,config,deps,db:process.env.DATABASE_URL!,redisUrl:process.env.REDIS_URL!});
      bindApiRuntime(api,path.join(__dirname,'provider-photo-recipe.mjs'));
      await runApiProducer(api,bytes,{dispatch:dispatch.api,mode,readback:dispatch.readback});
    } else {
      assert.equal(local.guard.snapshot().active,null);assert.equal(local.guard.snapshot().next,2);local.guard.startLane('private');
      privateRuntime=await createPrivateRuntime({root,out,guard:local.guard,original,f:local.fixture,sourceFingerprint:local.contract.sourceFingerprint,harnessFingerprint:local.contract.harnessFingerprint,producerHash:digest(fs.readFileSync(__filename)),db:process.env.DATABASE_URL!,redisUrl:process.env.REDIS_URL!,config,deps,dispatch:dispatch.private}) as PrivateRuntime;
      await runPrivateProducer(privateRuntime);
    }
    assert.equal(externalAttempts,0);
  } catch(error) {
    failed=true;local.guard.fail('FINAL_PRODUCER_FAILED');
    if(privateRuntime)privateRuntime.failure='FINAL_PRODUCER_FAILED';
    write(stage+'-first-failure.json',{diagnostic:safeFailure(error),at:new Date().toISOString()});process.exitCode=1;
  } finally {
    try {
      if(stage==='provider-photo') {
        assert(api,'MISSING_API_RUNTIME');
        try {if(failed&&api.disposableVerified)await cleanApiData(api,'failure-data-cleanup.json');}finally{await closeApiRuntime(api);}
      } else {
        assert(privateRuntime,'MISSING_PRIVATE_RUNTIME');
        try {await cleanupPrivateObjects(privateRuntime,failed);}finally{await cleanupPrivateRuntime(privateRuntime);}
        privateRuntime.save();if(!failed)finishPrivate(local,privateRuntime);
      }
      const observed=dispatch.readback();
      if(observed)write(stage+'-synthetic-readback.json',observed);
    } catch(error) {
      failed=true;process.exitCode=1;local.guard.fail('FINAL_CLEANUP_FAILED');
      write(stage+'-cleanup-failure.json',safeFailure(error));
    } finally {
      globalThis.fetch=nativeFetch;
      write(stage+'-terminal.json',{...mark,failed,externalAttempts,endedAt:new Date().toISOString(),parentStart:local.guard.snapshot().start,syntheticOnly:mode==='synthetic',fullDay137Acceptance:false});
    }
  }
}
execute().catch(error=>{console.error(JSON.stringify(safeFailure(error)));process.exitCode=1;});
