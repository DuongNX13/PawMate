import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {parseExecution} from '../day117/reconcile.mjs';
import {OUT,DOCS,write} from './baseline.mjs';
import {requireAcceptance} from './validate.mjs';
const absolute=p=>path.join(ROOT,p);
const walk=p=>fs.readdirSync(absolute(p),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(`${p}/${e.name}`):[`${p}/${e.name}`]);
const command=name=>{const r=read(`${OUT}/${name}.result.json`);assert.equal(r.exit_code,0,name);return r;};
const gatePath='docs/management/gates/D121-EXIT-20261019.json';

if(process.argv[2]==='artifacts'){
  command('serial-build');
  const reg=command('serial-regression-known-excluded');
  parseExecution(reg,fs.readFileSync(reg.stdout,'utf8'));
  fs.copyFileSync(absolute('mobile/build/app/outputs/flutter-apk/app-debug.apk'),absolute(`${OUT}/production-debug.apk`),fs.constants.COPYFILE_EXCL);
  fs.copyFileSync(absolute('mobile/coverage/lcov.info'),absolute(`${OUT}/coverage.lcov`),fs.constants.COPYFILE_EXCL);
  const lcov=fs.readFileSync(absolute(`${OUT}/coverage.lcov`),'utf8');
  const sum=prefix=>lcov.split(/\r?\n/).filter(l=>l.startsWith(prefix)).reduce((n,l)=>n+Number(l.slice(prefix.length)),0);
  const hit=sum('LH:'),total=sum('LF:');assert(hit>0&&hit<=total);
  write('coverage-summary.json',{hit,total,percent:100*hit/total,scope:'Filtered regression: excludes two known Onboarding failures; NOT full-suite acceptance',receipt:ref(`${OUT}/serial-regression-known-excluded.result.json`),lcov:ref(`${OUT}/coverage.lcov`)});
  const png=walk(`${OUT}/closure-captures`).filter(p=>p.endsWith('.png'));assert.equal(png.length,52);
  const captures=png.map(p=>{const old=p.replace('/closure-captures/','/visual-fix-candidates/');assert.equal(ref(p).sha256,ref(old).sha256);return{final:ref(p),reviewed_original:ref(old)};});
  write('visual-review.json',{kind:'SELF_CHECK_NOT_INDEPENDENT',resized:false,captures,boards:walk(`${OUT}/visual-boards-final`).map(ref),open_visual_blockers:['D121-B01','D121-B02'],limit:'Native target rendering/accessibility not proven; navigation wraps mid-word at320/text2; SDK summary date caption still ellipsized while full value is editable'});
  console.log(JSON.stringify({coverage:{hit,total,percent:100*hit/total},screenshots:png.length,apk:ref(`${OUT}/production-debug.apk`)}));
}
if(process.argv[2]==='gate'){
  const c=read(`${OUT}/partial-manifest.json`),a=read(`${OUT}/acceptance-validation.json`);
  assert.equal(c.decision,'BLOCKED');assert.equal(a.decision,'BLOCKED');assert.throws(()=>requireAcceptance(c));
  assert.equal(c.source_fingerprint,fingerprint(inventory()));
  for(const n of ['provenance','cleanup'])assert.equal(read(`${OUT}/${n}-validation.json`).decision,'PASS');
  const verify=v=>{if(!v||typeof v!=='object')return;if(typeof v.path==='string'&&typeof v.sha256==='string'&&typeof v.bytes==='number'){verifyArtifact(v);return;}Object.values(v).forEach(verify);};
  verify(c);verify(read(`${OUT}/visual-review.json`));verify(read(`${OUT}/coverage-summary.json`));
  const artifacts=Object.fromEntries(['partial-manifest.json','source-current.json','acceptance-validation.json','provenance-validation.json','cleanup-validation.json','visual-review.json','coverage-summary.json'].map(n=>[n,ref(`${OUT}/${n}`)]));
  const gate={day:121,decision:'BLOCKED',at:new Date().toISOString(),gate:'EIGHT_STRESS_AND_ADAPTIVE_PLATFORM_WIDGET_PROOFS',source_fingerprint:c.source_fingerprint,behavioral_variants_passed:14,behavioral_variants_required:16,behavioral_families_passed:7,families_required:8,adaptive_passed:10,goldens:22,goldens_required:24,open_blockers:c.open_blockers,filtered_regression:c.quality,coverage:read(`${OUT}/coverage-summary.json`),dependency:read(`${OUT}/baseline.json`).dependency,artifacts,report:ref('docs/qa/day121/DAY121_PROGRESS_20261019.md'),native_claim:false,day122_started:false,scope_note:'Behavioral counts do not close outstanding visual/navigation review; all-pass predicate intentionally rejects this candidate'};
  fs.writeFileSync(absolute(gatePath),JSON.stringify(gate,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({gate:gatePath,decision:gate.decision,blockers:gate.open_blockers}));
}
if(process.argv[2]==='seal'){
  const c=read(`${OUT}/partial-manifest.json`);assert.equal(c.source_fingerprint,fingerprint(inventory()));
  assert.equal(read(gatePath).decision,'BLOCKED');
  const paths=[...walk(OUT),...walk('scripts/qa/day121'),...walk('docs/qa/day121'),...DOCS,gatePath,...inventory().map(r=>r.path)];
  const stable=[...new Set(paths)].map(ref);
  stable.forEach(verifyArtifact);
  write('publication-seal.json',{decision:'SEALED_PARTIAL_NOT_ACCEPTED',at:new Date().toISOString(),source_fingerprint:c.source_fingerprint,stable_files:stable,day122_started:false,limit:'Hash stability/provenance is not application acceptance'});
  read(`${OUT}/publication-seal.json`).stable_files.forEach(verifyArtifact);
  console.log(JSON.stringify({decision:'SEALED_PARTIAL_NOT_ACCEPTED',pins:stable.length}));
}
