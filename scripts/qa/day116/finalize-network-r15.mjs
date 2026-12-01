import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from './evidence.mjs';
const out='output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r15';
const old=read(`${out}/publication-seal.json`);
const command=`${out}/publication-corrected-r15`;
const result=read(`${command}.result.json`);assert.equal(result.exit_code,0);assert(result.finished_at);
// The publisher accidentally included its own still-open stdout. This amendment
// only repairs that known writer pin AFTER terminal status; it cannot bless any
// source, report, test, screenshot or other changed input.
const repairable=`${command}.stdout.log`;
const mismatches=[];
for(const pin of old.stable_files){try{verifyArtifact(pin);}catch(error){assert.equal(pin.path,repairable);mismatches.push({before:pin,after:ref(pin.path),reason:'publisher stdout pinned while writer still active'});}}
assert.equal(mismatches.length,1);assert.equal(mismatches[0].before.bytes,0);assert(mismatches[0].after.bytes>0);
assert.equal(fingerprint(inventory()),old.source_fingerprint);
const artifacts=old.stable_files.map(p=>p.path===repairable?ref(p.path):p);
for(const ext of ['result.json','stderr.log'])artifacts.push(ref(`${command}.${ext}`));
artifacts.push(ref('scripts/qa/day116/finalize-network-r15.mjs'));
artifacts.forEach(verifyArtifact);
const amendment={at:new Date().toISOString(),decision:'PASS',day_acceptance:'BLOCKED',source_fingerprint:old.source_fingerprint,supersedes:ref(`${out}/publication-seal.json`),mismatches,artifacts,scope:'Terminal-writer pin correction only; original seal retained invalid, no acceptance inflation'};
const write=(p,d)=>fs.writeFileSync(path.join(ROOT,p),JSON.stringify(d,null,2)+'\n',{flag:'wx'});
write(`${out}/publication-amendment.json`,amendment);
const prior=read('docs/management/gates/D116-PROGRESS-20261015-R15.json');
const gate='docs/management/gates/D116-PROGRESS-20261015-R15A.json';
write(gate,{...prior,publication_amendment:ref(`${out}/publication-amendment.json`),supersedes:ref('docs/management/gates/D116-PROGRESS-20261015-R15.json'),publication_note:amendment.scope});
const stable=[...artifacts,ref(`${out}/publication-amendment.json`),ref(gate)];stable.forEach(verifyArtifact);
write(`${out}/publication-final-seal.json`,{at:new Date().toISOString(),decision:'PASS',day_acceptance:'BLOCKED',source_fingerprint:old.source_fingerprint,stable_files:stable});
console.log(JSON.stringify({publication:'PASS_AMENDED',source:old.source_fingerprint,pins:stable.length,open:41,day116:'BLOCKED'}));
