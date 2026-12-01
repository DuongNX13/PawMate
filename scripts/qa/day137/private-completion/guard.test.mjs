import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
import {openPrivateGuard,LIMITS} from './guard.mjs';
function setup(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'d137-private-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));let now=1000;
 const contract={limits:LIMITS,origin:'https://qeoowayxfqyhfcgnrfnv.supabase.co',authority:'latest-human-Day137-completion',syntheticOnly:false,runId:'fixture-not-native',owned:{auth:[],objects:[0,1,2].map(n=>({lane:'private',runId:'fixture-not-native',bucket:'fixture',key:'key-'+n}))}};
 const journal=path.join(dir,'guard.jsonl'),guard=openPrivateGuard({contract,journal,clock:()=>now});return {guard,contract,journal,advance:n=>{now+=n;}};}
test('ordinary cloud25 stops before dispatch, keeps11 cleanup reserve',t=>{const {guard}=setup(t);for(let i=0;i<25;i++){guard.claim({lane:'private',kind:'cloud',actionId:'o'+i});guard.settle('o'+i,200);}assert.throws(()=>guard.claim({lane:'private',kind:'cloud',actionId:'over'}));for(let i=0;i<11;i++){guard.claim({lane:'private',kind:'cloud',phase:'cleanup',actionId:'c'+i});guard.settle('c'+i,200);}assert.throws(()=>guard.claim({lane:'private',kind:'cloud',phase:'cleanup',actionId:'over-cleanup'}));assert.equal(guard.close().counts.cloud,36);});
test('failure prevents ordinary but permits bounded cleanup',t=>{const {guard}=setup(t);guard.fail('TEST_FAILURE');assert.throws(()=>guard.claim({lane:'private',kind:'runtime',actionId:'o'}));guard.claim({lane:'private',kind:'cloud',phase:'cleanup',actionId:'c'});guard.settle('c',200);assert(guard.close().failed);});
test('pending and action replay cannot close or dispatch twice',t=>{const {guard}=setup(t);guard.claim({lane:'private',kind:'runtime',actionId:'a'});assert.throws(()=>guard.close());assert.throws(()=>guard.claim({lane:'private',kind:'runtime',actionId:'a'}));guard.settle('a',200);guard.close();});
test('exclusive journal cannot reset clock or counters',t=>{const {guard,contract,journal}=setup(t);assert.throws(()=>openPrivateGuard({contract,journal}));guard.close();});
test('time reserve stops ordinary then cleanup at hard deadline',t=>{const {guard,advance}=setup(t);advance(106*60000);assert.throws(()=>guard.claim({lane:'private',kind:'cloud',actionId:'o'}));guard.claim({lane:'private',kind:'cloud',phase:'cleanup',actionId:'c'});guard.settle('c',200);advance(15*60000);assert.throws(()=>guard.claim({lane:'private',kind:'cloud',phase:'cleanup',actionId:'late'}));guard.close();});
