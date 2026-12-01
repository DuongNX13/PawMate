import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {spawnSync} from 'node:child_process';
const control='output-evidence/security/day137/d137-completion-20261005-r13';
assert(!fs.existsSync(control),'RUN_ALREADY_EXISTS');
const ref=p=>{const b=fs.readFileSync(p);return {path:p,bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')};};
const verify=f=>assert.deepEqual(ref(f.path),f),read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const source='output-evidence/security/day137/d137-vet-decimal-20261005-r12/source-manifest.json';
read(source).files.forEach(verify);
read('output-evidence/security/day137/d137-vet-decimal-20261005-r12/evidence-manifest.json').files.forEach(verify);
const historical=[];for(const d of ['d137-persistence-20261002-r6','d137-preferences-20261002-r7','d137-public-20261002-r8','d137-notifications-20261002-r9','d137-petrest-20261002-r10','d137-vetlocal-20261005-r11']){const p='output-evidence/security/day137/'+d+'/evidence-manifest.json';read(p).files.forEach(verify);historical.push(ref(p));}
fs.mkdirSync(control+'/rollback',{recursive:true});
const paths=['backend/src/repositories/prisma-review-store.ts','backend/package.json','backend/package-lock.json','backend/.eslintrc.cjs'];
const backups=paths.map(p=>{const to=control+'/rollback/'+p.split('/').at(-1);fs.copyFileSync(p,to,fs.constants.COPYFILE_EXCL);return {before:ref(p),rollback:ref(to)};});
const run=args=>{const r=spawnSync('git',args,{encoding:'utf8'});assert.equal(r.status,0);return r.stdout;};
fs.writeFileSync(control+'/dirty-inventory.txt',run(['status','--porcelain']),{flag:'wx'});
const contract='scripts/qa/day137/day137-completion-contract-r13.json';
fs.copyFileSync(contract,control+'/envelope.json',fs.constants.COPYFILE_EXCL);
fs.writeFileSync(control+'/baseline.json',JSON.stringify({status:'PASS_BEFORE_EDITS',createdAt:new Date().toISOString(),head:run(['rev-parse','HEAD']).trim(),source:ref(source),previousSourceFingerprint:read(source).sourceFingerprint,backups,contract:ref(contract),historicalManifests:historical,previousGate:ref('docs/management/gates/D137-SECURITY-PROGRESS-20261005-R12.json'),dirtyInventory:ref(control+'/dirty-inventory.txt')},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({verdict:'BASELINE_SAVED',control,backupFiles:backups.length,productionEdited:false}));
