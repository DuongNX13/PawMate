import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
import {validateProviderSlices} from './validate-day137-provider-evidence.mjs';
const root=path.resolve(import.meta.dirname,'../../..'),base='output-evidence/security/day137/',authRun='d137-local-20261002-r20',mediaRun='d137-local-20261002-r21';
const read=(r,n)=>JSON.parse(fs.readFileSync(path.join(root,base,r,n),'utf8'));
export function loadProviderInput(){return {sourceFingerprint:read('d137-entry-20261001-r1','contract.json').sourceFingerprint,auth:read(authRun,'cross-role-results.json'),media:read(mediaRun,'cross-role-results.json'),fieldsAuth:read(authRun,'field-assertions.json'),fieldsMedia:read(mediaRun,'field-assertions.json'),cloudAuth:read(authRun,'cloud-requests.json'),cloudMedia:read(mediaRun,'cloud-requests.json'),ownedAuth:read(authRun,'owned-provider-fixtures.json'),ownedMedia:read(mediaRun,'owned-provider-fixtures.json'),cleanAuth:read(authRun,'provider-cleanup.json'),cleanMedia:read(mediaRun,'provider-cleanup.json'),original:read(mediaRun,'original-upload.json'),byteProof:read(mediaRun,'sanitized-byte-proof.json'),loadOracle:(r,n)=>read(r,n)};}
test('positive actual immutable provider slices including failed-run history',()=>assert.equal(validateProviderSlices(loadProviderInput()).verdict,'PASS_PROVIDER_SUBSET'));
for(const [id,mutate] of [
 ['wrong source',i=>i.sourceFingerprint='0'.repeat(64)],['wrong run',i=>i.auth.cases[0].runId='stale'],['missing provider verify',i=>i.cloudAuth=i.cloudAuth.filter(c=>c.operation!=='auth_verify_owned')],
 ['unbound SQL',i=>i.loadOracle=()=>({runId:'stale'})],['forged field',i=>i.fieldsMedia[0].actual='forged'],['unverified cleanup',i=>i.cleanAuth.remainingAttemptedAccounts=1],
 ['extra Auth fixture',i=>i.ownedAuth.auth.push('extra')],['third object',i=>i.ownedMedia.objects.push({key:'extra'})],['configuration changed',i=>i.cleanMedia.afterSha256='changed'],
 ['missing sanitized hash',i=>i.byteProof.sanitizedSha256='bad'],['erase first-failure',i=>i.auth.cases=i.auth.cases.filter(c=>c.verdict==='PASS')],['failed transport',i=>i.cloudMedia[0].verdict='TRANSPORT_FAILURE']
])test('reject '+id,()=>{const i=loadProviderInput();mutate(i);assert.equal(validateProviderSlices(i).verdict,'FAIL');});
