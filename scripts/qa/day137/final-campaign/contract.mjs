import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {BASE,HELPERS,reference,verifyRefs} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/combined-local-contract.mjs';
import {LIMITS,LANES,loadContract,openCombinedGuard} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/combined-guard.mjs';
import {buildProviderPhotoPlan,digest,ORIGIN} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-plan.mjs';
import {createPrivateFixture,fixtureKeys,verifyFixture} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/private-producer.mjs';

export const WORK='scripts/qa/day137/final-campaign';
const FILES=['contract.mjs','dispatch.mjs','provider-photo-recipe.mjs','entry.ts','close.mjs','Invoke-FinalCampaign.ps1','controls.test.mjs','quality.mjs','README.md','recovery.mjs','recovery.test.mjs','redis-replay-proof.mjs','redis-replay-proof.test.mjs','provider-photo-transport.mjs','provider-response.mjs','provider-response.test.mjs','provider-verification-proof.test.mjs'];
export function location(root,out) {
  const relative=path.relative(root,out).replaceAll('\\','/');
  assert(/^d137-review-photo-final-(local|native)-[1-9][0-9]*$/.test(path.basename(out)),'FINAL_RUN_ID');
  assert.equal(relative,BASE+'/'+path.basename(out),'FINAL_OUTPUT');
  for(let p=path.resolve(out);p!==path.resolve(root);p=path.dirname(p)) if(fs.existsSync(p)) assert(!fs.lstatSync(p).isSymbolicLink(),'SYMLINK_OUTPUT');
  return relative;
}
function modeFor(out,mode) {
  assert(['synthetic','native'].includes(mode),'EXPLICIT_MODE');
  assert.equal(path.basename(out).includes('-local-'),mode==='synthetic','RUN_MODE_ID');
}
export function prepareCandidate(root,out,bytes,mode) {
  modeFor(out,mode);const relative=location(root,out),runId=path.basename(out);
  assert(fs.existsSync(out)&&!fs.existsSync(path.join(out,'harness.json')),'FRESH_CANDIDATE');
  const write=(n,v)=>fs.writeFileSync(path.join(out,n),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
  const source=JSON.parse(fs.readFileSync(path.join(root,BASE+'/source-candidate-8.json'),'utf8'));verifyRefs(root,source.files);
  const plan=buildProviderPhotoPlan(runId,bytes),fixture=createPrivateFixture(runId,bytes.original);
  write('source.json',source);write('plan.json',plan);write('planned-private-fixture.json',fixture);
  const shared=HELPERS.map(n=>BASE+'/native-controls/'+n);
  const extras=['scripts/qa/day137/Invoke-Day137QualityDatabase.ps1','scripts/qa/day137/day137-local-command.mjs','scripts/qa/day137/day137-public-sql-r8b.mjs','scripts/qa/day137/day137-final-provider-oracle-r24c.mjs','scripts/qa/day137/day137-review-photo-oracle-r27.mjs','scripts/qa/day137/day137-sql-timestamp-r24c.mjs',BASE+'/private-state-oracle.mjs'];
  const files=[relative+'/plan.json',relative+'/planned-private-fixture.json',...FILES.map(n=>WORK+'/'+n),...shared,...extras].map(p=>reference(root,p));
  assert.equal(new Set(files.map(r=>r.path)).size,files.length);
  const harnessFingerprint=digest(JSON.stringify(files));write('harness.json',{harnessFingerprint,files});
  write('candidate.json',{schemaVersion:1,runId,mode,sourceFingerprint:source.sourceFingerprint,harnessFingerprint,clockStarted:false,fullDay137Acceptance:false});
  return {relative,plan,fixture,source,harnessFingerprint};
}
export function activate(root,out,mode,{approvalPath,reviewPath}={}) {
  modeFor(out,mode);const relative=location(root,out),syntheticOnly=mode==='synthetic';
  const read=n=>JSON.parse(fs.readFileSync(path.join(out,n),'utf8'));
  const candidate=read('candidate.json'),plan=read('plan.json'),fixture=read('planned-private-fixture.json');
  assert.equal(candidate.mode,mode);assert.equal(candidate.clockStarted,false);
  assert(!fs.existsSync(path.join(out,'contract.json')),'NO_REACTIVATION');
  const common={runId:candidate.runId,sourceFingerprint:candidate.sourceFingerprint,harnessFingerprint:candidate.harnessFingerprint};
  const write=(n,v)=>fs.writeFileSync(path.join(out,n),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
  if(syntheticOnly) {
    write('approval.json',{...common,kind:'synthetic-local-control-not-authority',contractId:'d137-combined-final',origin:ORIGIN,limits:LIMITS,lanes:LANES,question:'Local readiness only; zero external calls',humanReply:'Synthetic test fixture, not human authority',recordedAt:new Date().toISOString()});
    write('review.json',{...common,verdict:'NO_MATERIAL_FINDINGS',independent:true,freshContext:true,syntheticOnly:true,reviewer:'synthetic-fixture-not-reviewer',scope:'combined-final-native-bindings-and-harness'});
  } else {
    assert(approvalPath&&reviewPath,'ACTUAL_AUTHORITY_AND_REVIEW_REQUIRED');
    for(const [name,p]of [['approval.json',approvalPath],['review.json',reviewPath]]) {
      assert(path.isAbsolute(p),'ABSOLUTE_PROOF_PATH');
      fs.copyFileSync(p,path.join(out,name),fs.constants.COPYFILE_EXCL);
    }
  }
  const ref=n=>reference(root,relative+'/'+n);
  write('contract.json',{...common,schemaVersion:1,contractId:'d137-combined-final',origin:ORIGIN,project:'qeoowayxfqyhfcgnrfnv',syntheticOnly,authorityStatus:'APPROVED_EXACT_SCOPE',limits:LIMITS,lanes:LANES,sourceManifest:ref('source.json'),harnessManifest:ref('harness.json'),approval:ref('approval.json'),review:ref('review.json'),privateFixture:ref('planned-private-fixture.json'),journalPath:relative+'/parent.jsonl',owned:{auth:plan.auth,objects:[...plan.objects,...plan.photoSlots,...fixtureKeys(fixture).map(k=>({...k,lane:'private',runId:candidate.runId}))]}});
  const options={root,contractPath:relative+'/contract.json',syntheticOnly};
  const guard=openCombinedGuard({...options,initialize:true});guard.startLane('provider');
  write('clock-start.json',{runId:candidate.runId,startedAt:new Date(guard.snapshot().start.at).toISOString(),deadline:new Date(guard.snapshot().deadline).toISOString(),preparedBeforeServices:true,syntheticOnly,fullDay137Acceptance:false});
  return guard;
}
export function openCampaign(root,out,bytes,mode) {
  modeFor(out,mode);const relative=location(root,out),options={root,contractPath:relative+'/contract.json',syntheticOnly:mode==='synthetic'};
  const {c:contract}=loadContract(options),guard=openCombinedGuard(options);
  const plan=JSON.parse(fs.readFileSync(path.join(out,'plan.json'),'utf8'));assert.deepEqual(plan,buildProviderPhotoPlan(contract.runId,bytes));
  verifyRefs(root,[contract.privateFixture]);const fixture=JSON.parse(fs.readFileSync(path.join(root,contract.privateFixture.path),'utf8'));verifyFixture(fixture,bytes.original,guard);
  return {relative,options,contract,guard,plan,fixture,planPath:relative+'/plan.json'};
}
