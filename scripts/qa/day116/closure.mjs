import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {REL,fingerprint} from './evidence.mjs';
import {verifyArtifact} from '../day115/validate.mjs';

export const CLOSURE='output-evidence/ui-v033-v034-runtime/day-116/closure-20261014-r9';
export const DIR=path.join(ROOT,CLOSURE);
export const PRODUCT='mobile/lib/features/rescue/presentation/rescue_map_screen.dart';
export const write=(name,value)=>fs.writeFileSync(path.join(DIR,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});

if(process.argv[2]==='init') {
  assert(!fs.existsSync(DIR),'Fresh closure root required');
  const prior=read(`${REL}/product-defect-r8/source-final.json`);
  const files=inventory();assert.equal(fingerprint(files),prior.fingerprint);
  const seal=read(`${REL}/r8-document-publication-validation.json`);seal.stable_files.forEach(verifyArtifact);
  const gate=read('docs/management/gates/D116-PROGRESS-20261014-R8.json');assert.equal(gate.decision,'BLOCKED');
  const srs=read('output-evidence/ui-v033-v034-runtime/day-81/windows/source/srs-readonly-extract.json');
  for(const b of Object.values(srs.workbooks))assert.equal(ref(b.path).sha256,b.sha256);
  const matrix=read(`${REL}/product-defect-r8/state-application-matrix.json`);
  assert.equal(matrix.rows.length,150);assert.equal(matrix.rows.filter(r=>r.status!=='TESTED').length,70);
  fs.mkdirSync(DIR);
  const scripts=fs.readdirSync(path.join(ROOT,'scripts/qa/day116')).filter(n=>fs.statSync(path.join(ROOT,'scripts/qa/day116',n)).isFile()).map(n=>`scripts/qa/day116/${n}`);
  const docs=['docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md','docs/management/pawmate_v033_v034_day_by_day_roadmap_v1_0_2026-08-26.md',...fs.readdirSync(path.join(ROOT,'docs/qa/day116')).map(n=>`docs/qa/day116/${n}`)];
  const backups=[...new Set([...files.map(r=>r.path),...scripts,...docs,...seal.stable_files.map(r=>r.path)])];
  for(const p of backups){const dest=path.join(DIR,'before',p);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(ROOT,p),dest,fs.constants.COPYFILE_EXCL);}
  const protectedPins=files.filter(r=>!r.path.startsWith('mobile/test/')&&r.path!==PRODUCT);
  write('baseline.json',{day:116,run_id:path.basename(DIR),at:new Date().toISOString(),git_head:execFileSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim(),dirty_status_sha256:crypto.createHash('sha256').update(execFileSync('git',['status','--porcelain=v1','-uno'],{cwd:ROOT})).digest('hex'),source_fingerprint:prior.fingerprint,files,protected:protectedPins,prior_gate:ref('docs/management/gates/D116-PROGRESS-20261014-R8.json'),prior_seal:seal,backup_files:backups.map(p=>({original:ref(p),copy:ref(`${CLOSURE}/before/${p}`)})),authority:{user_message:'thực thi',plan:ref('docs/qa/day116/DAY116_COMPLETION_PLAN_20261014.md'),production_allowlist:[PRODUCT],replacement_harness:['H05','H12','H16'],max_correction_per_new_failure_class:1,model_calls:0,cloud_calls:0},next_day_started:false});
  const groups={G1:['ST-01','ST-02','ST-03'],G2:['ST-04','ST-05','ST-06','ST-24','UX-27','UX-28'],G3:['ST-11','ST-12','ST-13','ST-16'],G4:['ST-15','ST-23'],G5:['ST-18','ST-19','ST-20','ST-22','UX-25']};
  write('backlog-initial.json',{day:116,denominator:150,rows:matrix.rows.filter(r=>r.status!=='TESTED').map(r=>({...r,work_package:r.status==='RECONCILIATION_REQUIRED'?'W1':r.status==='PRODUCT_DEFECT'?'W2':Object.entries(groups).find(([,ids])=>ids.includes(r.state_id))[0]})),additional_obligations:['C03','C04','C05','H05 replacement','H12 replacement','H16 replacement']});
  write('matrix-initial.json',matrix);
  console.log(JSON.stringify({entry:'PASS',source:prior.fingerprint,files:files.length,backups:backups.length,pending:70,root:CLOSURE}));
}
