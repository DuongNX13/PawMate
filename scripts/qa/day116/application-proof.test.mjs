import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, read} from '../day113/reconcile.mjs';
import {REL} from './evidence.mjs';
import {AUTH_TEST, ADOPTION_TEST, deriveProofs} from './application-proof.mjs';
const result=read(`${REL}/reference-captures-final.result.json`);
const text=p=>fs.readFileSync(path.resolve(ROOT,p),'utf8');
const valid={authSource:text(AUTH_TEST),adoptionSource:text(ADOPTION_TEST),stdout:text(result.stdout),exitCode:0,sameSource:true};
test('positive current proof identifies 25 guarded families and two actual retries',()=>{
  const proofs=deriveProofs(valid);assert.equal(proofs.length,27);
  assert.equal(new Set(proofs.map(r=>`${r.state_id}/${r.family_id}`)).size,27);
  for(const family of ['P2-05','P2-13','P2-14']) assert(!proofs.some(r=>r.state_id==='UX-26'&&r.family_id===family));
});
test('counterfactual removing one protected route is rejected',()=>{
  assert.throws(()=>deriveProofs({...valid,authSource:valid.authSource.replace("      '/profile/privacy',",'')}),/Unexecuted route/);
});
test('missing per-location outcome assertion is rejected',()=>{
  assert.throws(()=>deriveProofs({...valid,authSource:valid.authSource.replace("reason: '$location must require a valid secure session.'",'')}));
});
test('missing actual retry is rejected even with green suite',()=>{
  assert.throws(()=>deriveProofs({...valid,adoptionSource:valid.adoptionSource.replace("await tester.tap(find.text('Thử lại'))",'')}),/Missing outcome/);
});
test('missing post-retry request oracle is rejected',()=>{
  assert.throws(()=>deriveProofs({...valid,adoptionSource:valid.adoptionSource.replace('expect(source.detailCalls, hasLength(2))','')}),/Missing outcome/);
});
test('missing executed route test is rejected',()=>{
  assert.throws(()=>deriveProofs({...valid,stdout:valid.stdout.replace('guest is blocked from every protected route family','NOT_RUN')}));
});
test('missing executed adoption test is rejected',()=>{
  assert.throws(()=>deriveProofs({...valid,stdout:valid.stdout.replace('P2-10 generic error retries into the requested profile','NOT_RUN')}));
});
test('failed run cannot be reused',()=>assert.throws(()=>deriveProofs({...valid,exitCode:1})));
test('source drift cannot be reused',()=>assert.throws(()=>deriveProofs({...valid,sameSource:false})));
