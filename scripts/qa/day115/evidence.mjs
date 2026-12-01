import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {ROOT, read, ref, inventory} from '../day113/reconcile.mjs';

export const OUT = path.join(ROOT, 'output-evidence/ui-v033-v034-runtime/day-115/run-20261013-r1');
export const fingerprint = files => crypto.createHash('sha256').update(JSON.stringify(files)).digest('hex');
export const write = (name, value) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(value, null, 2)+'\n', {flag:'wx'});
if (process.argv[2] === 'lock115') {
  const files = inventory();
  const name=process.argv[3] ?? 'source-lock.json';
  assert(['source-lock.json','source-lock-final.json','source-lock-final-r2.json','source-lock-final-r3.json'].includes(name));
  write(name, {captured_at:new Date().toISOString(),files, fingerprint:fingerprint(files)});
  console.log(JSON.stringify({files:files.length,fingerprint:fingerprint(files)}));
}
if (process.argv[2] === 'start115') {
  assert(!fs.existsSync(OUT), 'Fresh run required');
  const seal = read('output-evidence/ui-v033-v034-runtime/day-114/layout-20261013-nav-r1/publication-seal.json');
  const ledgerPath = 'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md';
  const ledger = fs.readFileSync(path.join(ROOT, ledgerPath), 'utf8');
  const preLedger = ledger.replace(/## Day115 — Secondary contextual states[^]*?(?=## Day114 current gate)/, '');
  for (const pin of seal.files) {
    const hash = pin.path === ledgerPath
      ? crypto.createHash('sha256').update(preLedger).digest('hex') : ref(pin.path).sha256;
    assert.equal(hash, pin.sha256, pin.path);
  }
  const gate = read('docs/management/gates/D114-EXIT-20261013.json');
  assert.equal(gate.decision, 'PASS');
  const files = inventory();
  assert.equal(fingerprint(files), gate.source_fingerprint, 'D114 source drift');
  const srs = read('output-evidence/ui-v033-v034-runtime/day-81/windows/source/srs-readonly-extract.json');
  for (const book of Object.values(srs.workbooks)) assert.equal(ref(book.path).sha256, book.sha256);
  fs.mkdirSync(OUT, {recursive:true});
  fs.writeFileSync(path.join(OUT, 'ledger-before-day115.md'), preLedger, {flag:'wx'});
  const allowed = [
    'mobile/lib/features/pets/presentation/pet_detail_screen.dart',
    'mobile/lib/features/vets/presentation/vet_detail_screen.dart',
    'mobile/lib/features/rescue/presentation/rescue_case_detail_screen.dart',
  ];
  for (const p of allowed) {
    const backup = path.join(OUT, 'before', p);
    fs.mkdirSync(path.dirname(backup), {recursive:true});
    fs.copyFileSync(path.join(ROOT, p), backup, fs.constants.COPYFILE_EXCL);
  }
  write('baseline.json', {day:115, captured_at:new Date().toISOString(),
    head:execFileSync('git', ['rev-parse','HEAD'], {cwd:ROOT,encoding:'utf8'}).trim(),
    dirty_inventory_includes_untracked:true, files, source_fingerprint:fingerprint(files),
    dependency:ref('docs/management/gates/D114-EXIT-20261013.json'),
    checked_publication_seal:seal, production_allowlist:allowed,
    external_writes:0, day116_started:false});
  const ids = [...Array.from({length:10},(_,i)=>`ST-${i+15}`),...Array.from({length:4},(_,i)=>`UX-${i+25}`)];
  write('state-contract.json', ids.map(id=>({id,
    basis:Object.entries(srs.workbooks).map(([phase,w])=>({phase,
      row:w.sheets.State_Coverage.extractedRows.find(r=>r.values[0]===id)})),
    status:'NOT_RUN'})).concat(Array.from({length:8},(_,i)=>({id:`FO-P2-0${i+1}`,
      basis:'Live production router; rescueBrowse=false,rescueCreate=false',status:'NOT_RUN'}))));
  console.log(JSON.stringify({entry:'PASS',files:files.length,required:22,output:OUT}));
}
