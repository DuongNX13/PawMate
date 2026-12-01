import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { matchesRoute } from './validate-day137-pack.mjs';
const root=process.cwd();
const control='output-evidence/security/day137/d137-persistence-20261002-r6';
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const ref=p=>{const b=fs.readFileSync(path.resolve(root,p));return {path:p.replaceAll('\\','/'),bytes:b.length,sha256:hash(b)};};
const verify=r=>{const actual=ref(r.path);assert.equal(actual.bytes,r.bytes,r.path);assert.equal(actual.sha256,r.sha256,r.path);};
const write=(p,v)=>fs.writeFileSync(path.join(root,control,p),JSON.stringify(v,null,2)+'\n');
const proof=read(control+'/campaign-validation.json');
assert.equal(proof.verdict,'PASS_PERSISTENCE_CAMPAIGN');
const source=read('output-evidence/security/day137/d137-entry-20261001-r1/source-manifest.json');
for(const r of source.files)verify(r);
let historical=0;
const oldManifests=['d137-acceptance-local-20261002-r1','d137-provider-subset-freeze-20261002-r1','d137-local-media-closure-20261002-r2'];
for(const dir of oldManifests)for(const r of read('output-evidence/security/day137/'+dir+'/evidence-manifest.json').files){verify(r);historical++;}
const base='output-evidence/security/day137/d137-local-persist-20261002-r6c';
const effects='output-evidence/security/day137/d137-local-persist-20261002-r6e';
const original='output-evidence/security/day137/d137-local-persist-20261002-r6';
for(const dir of [original,base,effects]) {
  assert(Object.values(read(dir+'/cleanup.json')).every(v=>v===true));
  const c=read(dir+'/fixture-cleanup.json');assert.equal(c.remainingRows,0);assert.equal(c.redisRemaining,0);assert.equal(c.cloudCalls,0);
}
const draft=read('output-evidence/security/day137/d137-preflight-20261002-r6/state-contract.json');
const plan=read(base+'/plan.json');
const baseline=plan.cases.filter(c=>c.state==='active');
const bindings=baseline.map(c=>{
  const owners=draft.requirements.filter(r=>r.state==='baseline' && r.role===c.role && matchesRoute(r,c));
  assert.equal(owners.length,1,`CANONICAL_OWNER:${c.id}`);
  assert.equal(owners[0].expectedStatus,c.expectedStatus,`CANONICAL_STATUS:${c.id}`);
  return {canonicalRequirementId:owners[0].id,source:owners[0].basis,method:c.method,path:owners[0].path,role:c.role,caseId:c.id,expectedStatus:c.expectedStatus,run:base,sql:ref(base+'/'+c.id+'-sql.json'),recipe:ref(base+'/anchored-contract.json'),positiveSupplement:c.expectedStatus<300?effects:null};
});
assert.equal(bindings.length,65);
write('canonical-bindings.json',{sourceFingerprint:source.sourceFingerprint,baselineRequired:325,baselineExplicitSliceBound:65,otherBaselineRowsRequireBinding:260,bindings,fullDay137Acceptance:false});
write('cleanup-provenance-validation.json',{verdict:'PASS_LOCAL_PROVENANCE_READBACK',sourceFingerprint:source.sourceFingerprint,protectedFiles:source.files.length,historicalFiles:historical,cleanedRuns:3,cloudCalls:0,remoteProof:'historical hash/readback retained; no new cloud readback',sourceGate:ref('docs/management/gates/D136-SECURITY-EXIT-20261001.json'),previousGate:ref('docs/management/gates/D137-SECURITY-PROGRESS-20261002-R5.json')});
const roots=[original,base,effects,control];
const paths=[];
const visit=p=>{for(const e of fs.readdirSync(path.join(root,p),{withFileTypes:true})){const next=p+'/'+e.name;if(e.isDirectory())visit(next);else if(!['evidence-manifest.json','freeze-validation.json'].includes(e.name))paths.push(next);}};
for(const dir of roots)visit(dir);
for(const p of ['backend/scripts/day137-persistence-proof-r6.ts','backend/scripts/day137-persistence-proof-r6c.ts','backend/scripts/day137-persistence-proof-r6e.ts','backend/scripts/day137-persistence-budget-r6.mjs',...fs.readdirSync(path.join(root,'scripts/qa/day137')).filter(n=>/-r6[c|e]?\.(mjs|json|ps1)$/.test(n)).map(n=>'scripts/qa/day137/'+n)])paths.push(p);
const files=[...new Set(paths)].sort().map(ref);
let potentialSensitive=0;
for(const f of files) {
  if(!/\.(json|mjs|ts|log|ps1)$/.test(f.path))continue;
  const t=fs.readFileSync(path.join(root,f.path),'utf8');
  if(/\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\b/.test(t)||/\bsb_secret_[A-Za-z0-9]{12,}\b/.test(t))potentialSensitive++;
}
assert.equal(potentialSensitive,0,'RAW_TOKEN_SECRET_SCAN');
const manifest={schemaVersion:1,kind:'DAY137_PERSISTENCE_SLICE_FREEZE',createdAt:new Date().toISOString(),sourceFingerprint:source.sourceFingerprint,files,fileCount:files.length,secretScan:{patterns:'raw JWT / Supabase secret key',matches:potentialSensitive,scope:'local synthetic fixture evidence only; not comprehensive PII certification'},fullDay137Acceptance:false};
write('evidence-manifest.json',manifest);
for(const f of files)verify(f);
write('freeze-validation.json',{verdict:'PASS_STABLE_HASH_SECOND_READ',files:files.length,protectedFiles:source.files.length,historicalFiles:historical,manifest:ref(control+'/evidence-manifest.json'),fullDay137Acceptance:false});
console.log(JSON.stringify({verdict:'PASS_PERSISTENCE_SLICE_FREEZE',files:files.length,protectedFiles:source.files.length,historicalFiles:historical,explicitBaselineBindings:bindings.length}));
