import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {spawnSync} from 'node:child_process';
const root=process.cwd(),out=path.join(root,'output-evidence/security/day137/d137-preferences-20261002-r7');
assert(!fs.existsSync(out),'FRESH_CONTROL_ROOT');fs.mkdirSync(out,{recursive:true});
const write=(name,v)=>fs.writeFileSync(path.join(out,name),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const ref=p=>{const b=fs.readFileSync(path.join(root,p));return {path:p,bytes:b.length,sha256:sha(b)};};
const source=JSON.parse(fs.readFileSync('output-evidence/security/day137/d137-entry-20261001-r1/source-manifest.json','utf8'));
for(const f of source.files){assert.deepEqual(ref(f.path),f);}
const oldGate=ref('docs/management/gates/D137-SECURITY-PROGRESS-20261002-R6.json');assert.equal(oldGate.sha256,'608ec1c72166e558977d7781f6a31c006a1bc5d208e7dd0bb02fa5e43ab6b514');
const frozen=JSON.parse(fs.readFileSync('output-evidence/security/day137/d137-persistence-20261002-r6/evidence-manifest.json','utf8'));
for(const f of frozen.files)assert.deepEqual(ref(f.path),f);
fs.copyFileSync('scripts/qa/day137/day137-preferences-contract-r7.json',path.join(out,'envelope.json'));
const tests=['scripts/qa/day137/day137-preferences-plan-r7.test.mjs','scripts/qa/day137/day137-preferences-validator-r7.test.mjs','scripts/qa/day137/day137-persistence-binding-r7.test.mjs'];
function run(name,args,cwd=root){const r=spawnSync(process.execPath,args,{cwd,encoding:'utf8',timeout:120000});fs.writeFileSync(path.join(out,name+'.stdout.log'),r.stdout??'',{flag:'wx'});fs.writeFileSync(path.join(out,name+'.stderr.log'),r.stderr??'',{flag:'wx'});assert.equal(r.status,0,`${name}:${r.stdout}\n${r.stderr}`);return {name,command:[process.execPath,...args],exit:r.status};}
const results=[run('local-tests',['--test',...tests]),run('typecheck',['node_modules/typescript/bin/tsc','--noEmit','--target','ES2022','--module','commonjs','--esModuleInterop','--skipLibCheck','scripts/day137-preferences-proof-r7.ts'],path.join(root,'backend'))];
const files=['backend/scripts/day137-preferences-proof-r7.ts','backend/scripts/day137-preferences-budget-r7.mjs','scripts/qa/day137/day137-preferences-plan-r7.mjs','scripts/qa/day137/day137-preferences-effects-r7.mjs','scripts/qa/day137/validate-day137-preferences-r7.mjs','scripts/qa/day137/Invoke-Day137PreferencesMatrix-r7.ps1',...tests,'scripts/qa/day137/validate-day137-persistence-r7.mjs'];
write('preflight-validation.json',{verdict:'PASS_LOCAL_PREFLIGHT_ONLY',at:new Date().toISOString(),protectedFiles:source.files.length,historicalFiles:frozen.files.length,sourceFingerprint:source.sourceFingerprint,oldGate,results,files:files.map(ref),runtimeStarted:false,cloudCalls:0,wholeDayAcceptance:false});
console.log(JSON.stringify({verdict:'PASS_LOCAL_PREFLIGHT_ONLY',protected:source.files.length,historical:frozen.files.length,results}));
