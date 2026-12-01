import test from 'node:test';import assert from 'node:assert/strict';
import {loadPublicPack,validatePublicPack} from './validate-day137-public-r8.mjs';
const pack=()=>loadPublicPack(process.cwd(),'output-evidence/security/day137/d137-local-public-20261002-r8');
test('completed real public pack validates30 distinct cases and independent SQL',()=>{const p=validatePublicPack(pack());assert.equal(p.verdict,'PASS_PUBLIC_SLICE',JSON.stringify(p.errors));assert.equal(p.selected,30);});
test('missing case, nonzero native exit, wrong source and cleanup false reject',()=>{for(const mutate of [s=>s.results.cases.pop(),s=>s.summary.apiExit=1,s=>s.plan.sourceFingerprint='wrong',s=>s.cleanup.dataRemoved=false]){const s=pack();mutate(s);assert.equal(validatePublicPack(s).verdict,'PARTIAL');}});
test('wrong raw reference hash or raw SQL case identity rejected',()=>{let s=pack();s.results.cases[0].sqlRef.sha256='0'.repeat(64);assert.equal(validatePublicPack(s).verdict,'PARTIAL');s=pack();const load=s.loadReference;s.loadReference=ref=>{const d=load(ref);if(d.query)d.caseId='wrong';return d;};assert.equal(validatePublicPack(s).verdict,'PARTIAL');});
test('unapproved coherent recipe URL rejected without mutating files',()=>{const s=pack();s.plan.cases[0].url+='?unapproved=1';assert.equal(validatePublicPack(s).verdict,'PARTIAL');});
