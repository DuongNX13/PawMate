import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT, read, ref} from '../day113/reconcile.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261023-r17';
const out=path.join(ROOT,rel), contract=read(`${rel}/contract.json`);
assert(Date.now()<Date.parse(contract.deadline)-600000);
assert(!fs.existsSync(path.join(out,'manifest.json')));
const modes=['red','green','focused','analyze'];
const receipts=modes.map(mode=>{
 const r=read(`${rel}/${mode}.json`);
 assert.equal(r.exit_code,mode==='red'?1:0);
 r.inputs.forEach(p=>assert.deepEqual(ref(p.path),p));
 return ref(`${rel}/${mode}.json`);
});
const sourceCopy=read(`${rel}/source-copy.json`);
for(const p of sourceCopy.files) {
 assert.deepEqual(ref(p.source.path),p.source);
 assert.deepEqual(ref(p.copy.path),p.copy);
}
const git=(args)=>{const r=spawnSync('git',args,{cwd:ROOT,encoding:'utf8',timeout:10000,windowsHide:true});assert.equal(r.status,0);return r.stdout;};
const record={at:new Date().toISOString(),decision:'PASS_INTEGRATED_QA_LOCAL_AND_BUILD_INPUTS_ONLY',
 receipts,source_copy:ref(`${rel}/source-copy.json`),copied_files:sourceCopy.files.length,
 head:git(['rev-parse','HEAD']).trim(),dirty_paths_at_verification:git(['status','--short','--','mobile','scripts/qa/day122-closure']),
 rollback_root:'output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261023-r17-rollback',
 rollback_scope:'Exact pre-edit copies of nine QA/harness files; not a clean-checkout claim',
 source_fingerprint:contract.source_fingerprint,production_modified:false,
 fullDay122Acceptance:false,day122:'BLOCKED',day123:'NOT_STARTED'};
fs.writeFileSync(path.join(out,'qa-integration-validation.json'),JSON.stringify(record,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({decision:record.decision,files:record.copied_files}));
