import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT,read,ref} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {OUT,FAMILIES,DOCS,write} from './baseline.mjs';
import {verifySources,command} from './validate.mjs';

const GATE='docs/management/gates/D119-EXIT-20261019.json';
const REPORT='docs/qa/day119/DAY119_RESPONSIVE_DETAILS_REPORT_20261019.md';
if(process.argv[2]==='review119'){
  const boards=read(`${OUT}/visual-boards/index.json`);
  assert.equal(boards.length,12);assert(boards.every(b=>b.resized===false));
  const originals=[...new Set(boards.flatMap(b=>b.originals))];assert.equal(originals.length,36);
  write('visual-review.json',{decision:'PASS',kind:'SELF_CHECK',at:new Date().toISOString(),families:FAMILIES,originals:36,resized:false,
    inspected:['12 boards displayed via view_image detail original, including all36 PNG originals without resizing',
      'Default and scroll-end4families at360/390/430; long pet identity;12 dynamic requests; collapse and long selected case',
      'Whole return button safe above home indicator; natural wrapping; selected Details/Close reachable; fixed bottom nav unchanged'],
    findings_closed:['PetDetail whole CTA crossed bottom safe boundary by2dp at360/390; retainedRED andGREEN'],
    expected_behaviors:['Expanded/selected checkpoint may be scrolled by ensureVisible; top in filename denotes first captured checkpoint, not guaranteed offset0',
      'At list end the earlier hero/header may be outside viewport; this is scrolling, not text truncation',
      'Existing secondary rescue row breed preview may ellipsize; selected full name and important CTA are not truncated',
      'API/map/clock/route test fixtures are explicit doubles; QA sentinel adoption destinations are not accepted production detail screens'],
    artifacts:[...originals,...boards.map(b=>b.board)].map(ref),limits:'Implementation SELF_CHECK only. No independent review, native accessibility/IME/platform/live map or Figma update claim.'});
  console.log(JSON.stringify({visual:'PASS',originals:36,boards:12}));
}
if(process.argv[2]==='scan119'){
  const files=fs.readdirSync(path.join(ROOT,OUT)).filter(n=>/\.(stdout|stderr)\.log$/.test(n));
  const patterns=[/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g,/\bsk_live_[A-Za-z0-9]{16,}/g,/\beyJ[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\b/g];
  const hits=[];
  for(const file of files){const s=fs.readFileSync(path.join(ROOT,OUT,file),'utf8');patterns.forEach((re,i)=>{const count=[...s.matchAll(re)].length;if(count)hits.push({file,pattern:i,count});});}
  write('secret-scan.json',{decision:hits.length?'REVIEW_REQUIRED':'PASS',at:new Date().toISOString(),files:files.map(f=>ref(`${OUT}/${f}`)),hits,scope:'High-confidence private-key/live-token/JWT patterns in retained command stdout/stderr; not exhaustive PII or security audit',external_upload:false});
  assert.equal(hits.length,0);console.log(JSON.stringify({scan:'PASS',logs:files.length}));
}
if(process.argv[2]==='gate119'){
  verifySources();
  for(const n of ['acceptance','provenance','cleanup'])assert.equal(read(`${OUT}/${n}-validation.json`).decision,'PASS');
  const a=read(`${OUT}/acceptance-validation.json`);
  assert.equal(a.default_rows,12);assert.equal(a.targeted_passed,27);assert.equal(a.combined_families,21);assert.equal(a.combined_targeted_passed,99);assert.equal(a.next_day_started,false);
  const audit=command('harness-audit-r1');assert.equal(JSON.parse(audit.stdout).status,'healthy');
  const data={day:119,decision:'PASS',gate:'FULL_RESPONSIVE_DETAILS',at:new Date().toISOString(),source_fingerprint:a.source_fingerprint,
    scope:'DT-01/03/04/05 at360x800,390x844,430x932; Flutter widget with API/map/clock doubles',families:4,combined_full_responsive_families:21,viewport_rows:12,targeted_passed:27,combined_targeted_passed:99,
    full_passed:a.full_passed,existing_skip:a.existing_skip,coverage:a.coverage,production_files_changed:1,
    dependency:ref('docs/management/gates/D118-EXIT-20261019.json'),
    artifacts:Object.fromEntries(['responsive-matrix.json','source-final.json','acceptance-validation.json','provenance-validation.json','cleanup-validation.json','visual-review.json','secret-scan.json'].map(n=>[n,ref(`${OUT}/${n}`)])),
    report:ref(REPORT),review:'SELF_CHECK',native:'NOT_RUN',open_defects_in_scope:0,next_day_started:false,
    limits:['One existing backend logout integration skip remains NOT_RUN, not PASS',
      'No new dependency/security/CI audit or native Android/iOS/TalkBack/IME/GPS/live backend proof. Unchanged lockfiles/backend; no infrastructure changes.',
      'Global HarnessAudit healthy; no Day119-specific story ID assigned; no story acceptance claim.',
      'Optional TypeScript LSP unavailable locally; deterministic Node syntax/tests executed instead without installing tooling.',
      'Day120 not started; only widget/mobile layout Day119 accepted, not release approval']};
  fs.writeFileSync(path.join(ROOT,GATE),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({day:119,decision:'PASS',full:a.full_passed,coverage:a.coverage.percent}));
}
if(process.argv[2]==='seal119'){
  const {source}=verifySources();assert.equal(read(GATE).decision,'PASS');
  const walk=p=>fs.readdirSync(path.join(ROOT,p),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(`${p}/${e.name}`):[ref(`${p}/${e.name}`)]);
  const files=[...walk(OUT),...walk('scripts/qa/day119'),...walk('docs/qa/day119'),...DOCS.map(ref),ref(GATE),ref('output-evidence/ui-v033-v034-runtime/day-118/run-20261019-r1/publication-seal.json')];
  files.forEach(verifyArtifact);await new Promise(resolve=>setTimeout(resolve,200));files.forEach(verifyArtifact);
  write('publication-seal.json',{day:119,decision:'PASS',at:new Date().toISOString(),source_fingerprint:source.fingerprint,stable_files:files});
  read(`${OUT}/publication-seal.json`).stable_files.forEach(verifyArtifact);
  console.log(JSON.stringify({publication:'PASS',pins:files.length}));
}
