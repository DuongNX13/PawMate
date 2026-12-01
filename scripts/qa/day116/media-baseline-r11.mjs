import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from './evidence.mjs';
const out='output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r11';
const seal=read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261014-r10/r10-publication-seal.json');
seal.stable_files.forEach(verifyArtifact);assert.equal(fingerprint(inventory()),seal.source_fingerprint);
assert(!fs.existsSync(path.join(ROOT,out)));fs.mkdirSync(path.join(ROOT,out));
const files=inventory();
const baseline={day:116,run:'closure-20261015-r11',at:new Date().toISOString(),files,source_fingerprint:fingerprint(files),
  protected:files.filter(p=>!p.path.startsWith('mobile/test/')),production_allowlist:[],
  predecessor:ref('docs/management/gates/D116-PROGRESS-20261014-R10.json'),
  predecessor_seal:ref('output-evidence/ui-v033-v034-runtime/day-116/closure-20261014-r10/r10-publication-seal.json'),
  scope:'G3 media/permission proof only; no production writes. Preserve first failure; one evidenced harness correction per failure class. No native/cloud/model calls.',next_day_started:false};
fs.writeFileSync(path.join(ROOT,out,'baseline.json'),JSON.stringify(baseline,null,2)+'\n',{flag:'wx'});
fs.copyFileSync(path.join(ROOT,'output-evidence/ui-v033-v034-runtime/day-116/closure-20261014-r10/progress/state-application-matrix.json'),path.join(ROOT,out,'matrix-initial.json'),fs.constants.COPYFILE_EXCL);
console.log(JSON.stringify({baseline:'PASS',files:files.length,out}));
