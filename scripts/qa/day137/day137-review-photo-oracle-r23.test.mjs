import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import path from'node:path';import{createHash}from'node:crypto';
import{validatePhotoCase,validatePhotoCombined}from'./day137-review-photo-oracle-r23.mjs';
const root=path.resolve(import.meta.dirname,'../../..'),read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const runs=['d137-review-photo-20261005-r23','d137-review-photo-20261005-r23b'],base='output-evidence/security/day137/';
const packets=runs.map(r=>read(base+r+'/state-results.json')),fixtures=runs.map(r=>read(base+r+'/fixture.json')),journal=read(base+runs[1]+'/provider-journal.json');
const source=read(base+'d137-completion-20261005-r13/source-manifest.json').sourceFingerprint;
const hashes=runs.map((_,i)=>createHash('sha256').update(fs.readFileSync(path.join(root,'backend/scripts/day137-review-photo-proof-r23'+(i?'b':'')+'.ts'))).digest('hex'));
test('real five accepted native cases with first failed owner preserved',()=>assert.equal(validatePhotoCombined(packets,fixtures,journal,source,hashes).nativeCases,5));
test('reject stale run, source, producer and absent required role',()=>{
  for(const mutate of [p=>p[1].runId='stale',p=>p[1].sourceFingerprint='wrong',p=>p[1].producerHash='wrong',p=>p[1].cases.pop()]){const p=structuredClone(packets);mutate(p);assert.throws(()=>validatePhotoCombined(p,fixtures,journal,source,hashes));}
});
test('semantic predicates independently reject bytes, caller, DTO, SQL and session defects',()=>{
  for(const mutate of [c=>c.actions[0].body.data.sizeBytes=0,c=>c.native.remoteByteSha256='wrong',c=>c.native.auth.sessions[0].fields.userId='wrong',c=>c.sqlAfter.users.count++,c=>c.native.providerCallsDelta=0,c=>c.native.auth.sessions[0].ttlMs=-1]){const c=structuredClone(packets[1].cases[0]);mutate(c);assert.throws(()=>validatePhotoCase(c,fixtures[1].values,journal.cloudJournal));}
});
test('reject overwrite, mismatched provider bytes, incomplete delete and no empty-prefix proof',()=>{
  for(const mutate of [j=>j.cloudJournal[0].upsert=true,j=>j.cloudJournal[1].responseByteSha256='wrong',j=>j.cloudJournal[8].keys.pop(),j=>j.cloudJournal[9].responseByteSha256='wrong']){const j=structuredClone(journal);mutate(j);assert.throws(()=>validatePhotoCombined(packets,fixtures,j,source,hashes));}
});
