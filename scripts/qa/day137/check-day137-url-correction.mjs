import fs from 'node:fs'; import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
const folder='output-evidence/security/day137/d137-continuation-20261002-r1';
const base='https://qeoowayxfqyhfcgnrfnv.supabase.co/';
const old=new URL(base+'/storage/v1/object/public/private/fixture');
const fixed=new URL('/storage/v1/object/public/private/fixture',base);
const red=spawnSync(process.execPath,['-e', "require('node:assert/strict').ok(new URL(process.argv[1]).pathname.startsWith('/storage/v1/'),'CLOUD_STORAGE_ONLY')",old.href],{encoding:'utf8'});
assert.equal(red.status,1); assert(red.stderr.includes('CLOUD_STORAGE_ONLY'));
fs.writeFileSync(folder+'/url-counterfactual-red.stderr.log',red.stderr,{flag:'wx'});
assert(fixed.pathname.startsWith('/storage/v1/')); assert.equal(fixed.hostname,new URL(base).hostname);
for(const candidate of [base,base.slice(0,-1)])assert.equal(new URL('/storage/v1/object/public/private/fixture',candidate).href,fixed.href);
fs.writeFileSync(folder+'/url-counterfactual.json',JSON.stringify({classification:'TEST_DEFECT',source:'r10 stderr + existing base URL trailing slash',oldPath:old.pathname,correctedPath:fixed.pathname,redExit:red.status,greenExit:0,networkCalls:0},null,2),{flag:'wx'});
const t=spawnSync(process.execPath,['node_modules/typescript/bin/tsc','--noEmit','--target','ES2022','--module','commonjs','--esModuleInterop','--skipLibCheck','scripts/day137-final-cross-role-proof-r2.ts'],{cwd:'backend',encoding:'utf8'});
fs.writeFileSync(folder+'/r2-typecheck.stdout.log',t.stdout,{flag:'wx'}); fs.writeFileSync(folder+'/r2-typecheck.stderr.log',t.stderr,{flag:'wx'});
assert.equal(t.status,0,t.stdout); console.log(JSON.stringify({red:red.status,green:0,typecheck:t.status}));

