import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';
const out='output-evidence/security/day137/d137-vet-decimal-20261005-r12';assert(!fs.existsSync(out));fs.mkdirSync(out,{recursive:true});
const ref=p=>{const b=fs.readFileSync(p);return {path:p,bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')};},read=p=>JSON.parse(fs.readFileSync(p,'utf8')),verify=f=>assert.deepEqual(ref(f.path),f);
const source=read('output-evidence/security/day137/d137-entry-20261001-r1/source-manifest.json');source.files.forEach(verify);
let historical=0;for(const n of ['d137-persistence-20261002-r6','d137-preferences-20261002-r7','d137-public-20261002-r8','d137-notifications-20261002-r9','d137-petrest-20261002-r10','d137-vetlocal-20261005-r11']){const m=read('output-evidence/security/day137/'+n+'/evidence-manifest.json');m.files.forEach(verify);historical+=m.files.length;}
const target='backend/src/repositories/prisma-vet-nearby-store.ts';
fs.copyFileSync(target,out+'/prisma-vet-nearby-store.pre-fix.ts',fs.constants.COPYFILE_EXCL);
fs.copyFileSync('scripts/qa/day137/day137-vet-decimal-contract-r12.json',out+'/envelope.json',fs.constants.COPYFILE_EXCL);
const pre={status:'PASS_PREFLIGHT_BEFORE_PRODUCT_EDIT',createdAt:new Date().toISOString(),sourceManifest:ref('output-evidence/security/day137/d137-entry-20261001-r1/source-manifest.json'),sourceFingerprint:source.sourceFingerprint,protectedFiles:source.files.length,historicalFiles:historical,productionTarget:ref(target),rollback:ref(out+'/prisma-vet-nearby-store.pre-fix.ts'),originalGate:ref('docs/management/gates/D137-SECURITY-PROGRESS-20261005-R11.json'),contract:ref(out+'/envelope.json')};
fs.writeFileSync(out+'/pre-edit-baseline.json',JSON.stringify(pre,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(pre));
