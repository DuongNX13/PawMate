import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CONTRACT_ID, LIMITS, validateEnvelope, validateBudget, initializeBudget, claimRequest, closeBudget } from '../../../backend/scripts/day137-review-photo-budget-r27.mjs';
import { artifact, ORIGIN } from './day137-provider-budget-r26.mjs';

const now = Date.parse('2026-10-07T12:00:00Z');
function fixture() {
  const c = { schemaVersion: 1, day: 137, contractId: CONTRACT_ID, runId: 'd137-review-photo-synthetic-r27', origin: ORIGIN,
    allowlistedProject: 'qeoowayxfqyhfcgnrfnv', requiredCaseIds: ['anonymous','owner_adopter','outsider','shelter_A','shelter_B'].map(r => 'D137-R27-photo-'+r),
    cloudCallsMax: 10, cloudOrdinaryMax: 8, cloudCleanupReserve: 2, runtimeCallsMax: 40, runtimeMinutesMax: 30,
    maximumOwnedAuthAccounts: 0, maximumOwnedStorageObjects: 4, modelEvaluationCallsMax: 0, fullDay137Acceptance: false, authorityStatus: 'APPROVED_EXACT_SCOPE' };
  const approval = { kind: 'direct-human-exact-scope', runId: c.runId, contractId: c.contractId, origin: ORIGIN, limits: LIMITS,
    question: 'Synthetic contract validation only', humanReply: 'Synthetic fixture, not live human authorization', recordedAt: new Date(now).toISOString() };
  const parent = { startedAt: new Date(now-1000).toISOString(), absoluteDeadline: new Date(now+1500000).toISOString(), fullDay137Acceptance: false };
  return { c, approval, parent };
}
test('valid synthetic scoped contract and clipped parent clock', () => {
  const {c,approval,parent}=fixture(); assert.equal(validateEnvelope(c,approval,parent),true);
  const s={runId:c.runId,envelopeId:c.contractId,envelopeSha256:'test',startedAt:new Date(now).toISOString(),
    deadlineMs:now+1500000,parentDeadlineMs:now+1500000,cloud:0,runtime:0,cleanup:0,total:0,phase:'ordinary'};
  assert.equal(validateBudget(s,c,'test',parent),true);
  s.deadlineMs=now+1800000;assert.throws(()=>validateBudget(s,c,'test',parent),/CLOCK_RESET/);
});
for(const [name,mutate] of [
  ['wrong project',x=>x.c.origin='https://other.supabase.co'],['pending authority',x=>x.c.authorityStatus='PENDING'],
  ['old namespace',x=>x.c.contractId='r23'],['oversized cap',x=>x.c.cloudCallsMax++],
  ['role omitted',x=>x.c.requiredCaseIds.pop()],['old approval',x=>x.approval.runId='old'],
  ['invalid parent',x=>x.parent.absoluteDeadline=x.parent.startedAt],
])test('refuses '+name,()=>{const x=fixture();mutate(x);assert.throws(()=>validateEnvelope(x.c,x.approval,x.parent));});
function installed(fn) {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'d137-photo-unit-'));
  try {
    const {c,approval,parent}=fixture(),folder=path.join(root,'output-evidence/security/day137/synthetic');fs.mkdirSync(folder,{recursive:true});
    for(const [name,value] of [['approval',approval],['parent',parent],['basis',{synthetic:true}]])fs.writeFileSync(path.join(root,name+'.json'),JSON.stringify(value));
    const basis=artifact(root,'basis.json');fs.writeFileSync(path.join(root,'source.json'),JSON.stringify({sourceFingerprint:'synthetic',files:[basis]}));
    Object.assign(c,{authorityApproval:artifact(root,'approval.json'),parentContract:artifact(root,'parent.json'),sourceManifest:artifact(root,'source.json'),sourceFingerprint:'synthetic',refs:[basis]});
    const p=path.join(folder,'envelope.json');fs.writeFileSync(p,JSON.stringify(c));return fn({root,p,c});
  }finally{fs.rmSync(root,{recursive:true,force:true});}
}
test('pending authority creates no clock; exact fresh initialization is exclusive',()=>installed(({root,p,c})=>{
  c.authorityStatus='PENDING';fs.writeFileSync(p,JSON.stringify(c));assert.throws(()=>initializeBudget(p,undefined,now,root),/AUTHORITY/);
  assert(!fs.existsSync(path.join(path.dirname(p),'request-budget.json')));
  c.authorityStatus='APPROVED_EXACT_SCOPE';fs.writeFileSync(p,JSON.stringify(c));initializeBudget(p,undefined,now,root);
  assert.throws(()=>initializeBudget(p,undefined,now,root),/EEXIST/);
}));
test('overspend latches ordinary traffic, preserves cleanup reserve and cannot reopen',()=>installed(({root,p})=>{
  initializeBudget(p,undefined,now,root);for(let i=0;i<8;i++)claimRequest(p,'cloud',false,now+1,root);
  assert.throws(()=>claimRequest(p,'cloud',false,now+1,root),/REQUEST_BUDGET/);
  assert.throws(()=>claimRequest(p,'runtime',false,now+1,root),/CLEANUP_IS_TERMINAL/);
  for(let i=0;i<2;i++)claimRequest(p,'cloud',true,now+1,root);
  assert.throws(()=>claimRequest(p,'cloud',true,now+1,root),/REQUEST_BUDGET/);
  closeBudget(p,'TEST_STOP',now+2);assert.throws(()=>claimRequest(p,'cloud',true,now+3,root),/CLOSED_ENVELOPE/);
}));
test('envelope tamper and cleanup deadline are rejected',()=>installed(({root,p,c})=>{
  initializeBudget(p,undefined,now,root);assert.throws(()=>claimRequest(p,'cloud',true,now+1500000,root),/CLEANUP_RESERVE/);
  c.changed=true;fs.writeFileSync(p,JSON.stringify(c));assert.throws(()=>claimRequest(p,'cloud',true,now+2,root),/ENVELOPE_CHANGED/);
}));
