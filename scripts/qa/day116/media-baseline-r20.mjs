import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from './evidence.mjs';
const previous='output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r19';
const out='output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r20';
const seal=read(`${previous}/publication-seal.json`);seal.stable_files.forEach(verifyArtifact);
const files=inventory(),source_fingerprint=fingerprint(files);assert.equal(source_fingerprint,seal.source_fingerprint);
assert(!fs.existsSync(path.join(ROOT,out)));fs.mkdirSync(path.join(ROOT,out));
for(const p of ['docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md','mobile/lib/features/pets/presentation/create_pet_screen.dart','mobile/test/features/pets/day116_pet_upload_recovery_test.dart']){
  const dest=path.join(ROOT,out,'before',p);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(ROOT,p),dest,fs.constants.COPYFILE_EXCL);
}
fs.writeFileSync(path.join(ROOT,out,'baseline.json'),JSON.stringify({at:new Date().toISOString(),files,source_fingerprint,protected:files.filter(x=>!x.path.startsWith('mobile/test/')),predecessor:ref(`${previous}/publication-seal.json`),authority:'Test-only ST16 Pet upload CTA verification; production correction needs prior scoped deviation.',next_day_started:false},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({baseline:'PASS',files:files.length,source_fingerprint,pins:seal.stable_files.length}));
