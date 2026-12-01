import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {ROOT, read, ref, inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from '../day116/evidence.mjs';

export const OUT = 'output-evidence/ui-v033-v034-runtime/day-122/run-20261020-r1';
export function write(name, value) {
  const p = path.join(ROOT, OUT, name);
  fs.mkdirSync(path.dirname(p), {recursive: true});
  fs.writeFileSync(p, JSON.stringify(value, null, 2) + '\n', {flag: 'wx'});
}
export function responsiveInventory() {
  const rows = [118,119,120].flatMap(day => read(`output-evidence/ui-v033-v034-runtime/day-${day}/run-20261019-r1/responsive-matrix.json`).rows.map(r => ({
    id: `ANDROID-${r.id}`, family:r.family, viewport:[r.width,r.height],
    basis:`Day${day} ${r.test}`, reference_only:r.golden, verdict:'NOT_RUN', evidence:[],
  })));
  const stress = read('output-evidence/ui-v033-v034-runtime/day-121/closure-20261020-r2/acceptance-manifest.json').rows.filter(r=>r.platform==='android');
  for(const r of stress) rows.push({id:`ANDROID-STRESS-${r.family}`,family:r.family,viewport:r.viewport,text_scale:2,basis:r.test,reference_only:r.golden,verdict:'NOT_RUN',evidence:[]});
  assert.equal(rows.length,113);
  assert.equal(new Set(rows.map(r=>r.id)).size,113);
  for(const r of rows) assert(r.viewport.every(Number.isFinite),r.id);
  return rows;
}
// Imported historical utilities have legacy CLI branches named "baseline".
// Use a lane-specific verb so imports remain read-only.
if(process.argv[2]==='init-day122') {
  assert(!fs.existsSync(path.join(ROOT,OUT)),'Fresh run required');
  const seal=read('output-evidence/ui-v033-v034-runtime/day-121/closure-20261020-r2/publication-seal.json');
  for(const r of seal.stable_files) {
    if(r.path==='docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md') {
      const current=fs.readFileSync(path.join(ROOT,r.path),'utf8');
      const start=current.indexOf('## Trạng thái hiện hành —20/10/2026 — Day122 IN PROGRESS');
      const end=current.indexOf('## Trạng thái hiện hành —20/10/2026 — Day121 PASS');
      assert(start>=0 && end>start,'Expected one exact ledger prepend');
      const prior=current.slice(0,start)+current.slice(end);
      assert.equal(crypto.createHash('sha256').update(prior).digest('hex'),r.sha256,'Only the approved Day122 ledger prepend may differ');
    } else verifyArtifact(r);
  }
  const gate=read('docs/management/gates/D121-EXIT-20261020.json');
  const files=inventory();
  assert.equal(gate.decision,'PASS');
  assert.equal(fingerprint(files),gate.source_fingerprint);
  const baseline={day:122,at:new Date().toISOString(),git_head:execFileSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim(),source_fingerprint:fingerprint(files),files,
    dependency:ref('docs/management/gates/D121-EXIT-20261020.json'),publication_pins_verified:seal.stable_files.length,
    immutable_apk:ref('output-evidence/ui-v033-v034-runtime/day-121/closure-20261020-r2/production-debug.apk'),
    entry:ref('docs/qa/day122/DAY122_ENTRY_CONTRACT.md'),production_writes:false,day123_started:false};
  write('baseline.json',baseline);
  write('responsive-inventory.json',{day:122,required:113,rows:responsiveInventory()});
  write('talkback-inventory.json',{day:122,required:7,rows:['AUTH','HOME-PET','VET','HEALTH','NOTIFICATIONS','RESCUE','ADOPTION-CHAT'].map(id=>({id:`TB-${id}`,verdict:'NOT_RUN',evidence:[]}))});
  console.log(JSON.stringify({out:OUT,source:files.length,pins:seal.stable_files.length,rows:113}));
}
