import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
export const REL='output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1';
export const OUT=path.join(ROOT,REL);
export const fingerprint=files=>crypto.createHash('sha256').update(JSON.stringify(files)).digest('hex');
export const write=(name,value)=>fs.writeFileSync(path.join(OUT,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
export const REQUIRED=[...Array.from({length:24},(_,i)=>`ST-${String(i+1).padStart(2,'0')}`),...Array.from({length:4},(_,i)=>`UX-${i+25}`),...Array.from({length:8},(_,i)=>`FO-P2-0${i+1}`)];
if(process.argv[2]==='start') {
  assert(!fs.existsSync(OUT),'Fresh run required');
  const gate=read('docs/management/gates/D115-EXIT-20261013.json');
  assert.equal(gate.decision,'PASS');
  const seal=read('output-evidence/ui-v033-v034-runtime/day-115/run-20261013-r1/publication-seal.json');
  seal.files.forEach(verifyArtifact);
  const files=inventory(); assert.equal(fingerprint(files),gate.source_fingerprint);
  const srs=read('output-evidence/ui-v033-v034-runtime/day-81/windows/source/srs-readonly-extract.json');
  for(const b of Object.values(srs.workbooks)) assert.equal(ref(b.path).sha256,b.sha256);
  fs.mkdirSync(OUT,{recursive:true});
  const before=[
    'mobile/test/test_support/day114_capture.dart','mobile/test/test_support/day115_capture.dart',
    'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md',
    'docs/management/pawmate_v033_v034_day_by_day_roadmap_v1_0_2026-08-26.md',
  ];
  for(const p of before) {const dest=path.join(OUT,'before',p);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(ROOT,p),dest,fs.constants.COPYFILE_EXCL);}
  write('baseline.json',{day:116,run_id:path.basename(OUT),captured_at:new Date().toISOString(),git_head:execFileSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim(),files,source_fingerprint:fingerprint(files),dependency:ref('docs/management/gates/D115-EXIT-20261013.json'),checked_seal:seal,before:before.map(p=>({original:ref(p),backup:ref(`${REL}/before/${p}`)})),production_writes:0,external_writes:0,next_day_started:false});
  const rows=REQUIRED.map(id=>({id,status:'NOT_RUN',basis:Object.entries(srs.workbooks).flatMap(([phase,b])=>b.sheets.State_Coverage.extractedRows.filter(r=>r.values[0]===id).map(r=>({phase,workbook:ref(b.path),row:r.row,name:r.values[1],trigger:r.values[2],expected:r.values[3],coverage:r.values[4],qa:r.values[5]})))}));
  write('contract.json',{schema_version:1,day:116,required:REQUIRED,rows,allowed_reads:['docs/qa','docs/product','docs/management','mobile/lib','mobile/test','mobile/assets','mobile/pubspec.yaml','mobile/pubspec.lock','scripts/qa','output-evidence/ui-v033-v034-runtime'],allowed_writes:['mobile/test','scripts/qa/day116','docs/qa/day116','docs/management/current-day-status','output-evidence/ui-v033-v034-runtime/day-116','Knowledge log/day116'],production_writes:0,model_calls:0,cloud_calls:0,max_correction_per_failure_class:1,stop:['product defect','drift','recurring corrected harness failure','new authority'],review_mode:'SELF_CHECK'});
  console.log(JSON.stringify({entry:'PASS',pins:seal.files.length,files:files.length,required:rows.length,output:OUT}));
}
