import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT,read,ref} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {OUT,FAMILIES,DOCS,write} from './baseline.mjs';
import {verifySources,command,LEGACY} from './validate.mjs';

const GATE='docs/management/gates/D120-EXIT-20261019.json';
const REPORT='docs/qa/day120/DAY120_SUPPORT_SCALING_REPORT_20261019.md';
if(process.argv[2]==='review120'){
 const boards=read(`${OUT}/visual-boards/index.json`),legacy=read(`${OUT}/legacy-comparisons/index.json`);
 assert.equal(boards.length,56);assert(boards.every(b=>b.resized===false));
 const originals=[...new Set(boards.flatMap(b=>b.originals))];assert.equal(originals.length,112);
 const equality=originals.map(p=>{const before=p.replace('/final-accepted-layout/','/actions-ime-first/');
  const a=ref(before),b=ref(p);assert.equal(a.sha256,b.sha256);assert.equal(a.bytes,b.bytes);return{reviewed:a,final:b};});
 assert.equal(legacy.length,8);assert.deepEqual(legacy.map(x=>x.after).sort(),[...LEGACY].sort());assert(legacy.every(x=>!x.resized&&x.changed_percent>0&&x.changed_percent<1));
 write('visual-review.json',{decision:'PASS',kind:'SELF_CHECK',at:new Date().toISOString(),families:FAMILIES,originals:112,resized:false,legacy_comparisons:8,
  inspected:['56 lossless endpoint boards displayed via view_image detail original before final compare; all112 final PNGs byte-identical to those inspected',
   'Eight legacy Pet Create/Edit before/after boards independently displayed at original resolution in this implementation session',
   'Natural Vietnamese wrapping, card/photo alignment, scroll ends, whole CTA safe bounds, native button target geometry and draft retention inspected'],
  findings_closed:['Species SegmentedButton native action was40dp; padded target is48dp and lower-edge tap selects cat at both endpoints. Controlled pre-fix mutation RED and final implementation GREEN.'],
  expected_behaviors:['Some first checkpoints scroll to active/seeded fields; top suffix is first checkpoint, not a guarantee of offset0',
   'Form content can extend below initial viewport; scroll-end and IME checkpoints prove reachability, not a single-screen fit',
   'Existing compact secondary previews may ellipsize; important CTA text is checked against truncation',
   'Pet form retains existing one-column escape at narrow inner width and paired fields at larger width; no new global responsive wrapper',
   'Native type tokens and user TextScaler preserved rather than uniformly shrinking typography',
   'The copied golden-first-failures folder also contains pre-existing historical diagnostics; only eight named Day120 legacy mismatches are attributed to this fix'],
  equality,legacy,
  artifacts:[...originals,...boards.map(b=>b.board),...legacy.flatMap(x=>[x.before,x.after,x.board])].map(ref),
  limits:'SELF_CHECK only; no independent reviewer, Figma update, native IME/TalkBack/GPS, real API/map or Android/iOS visual acceptance. IME tests simulate viewInsets and retain seeded draft; they do not type via a native keyboard.'});
 console.log(JSON.stringify({visual:'PASS',boards:56,originals:112,legacy:8,byteIdentical:112}));
}
if(process.argv[2]==='scan120'){
 const logs=fs.readdirSync(path.join(ROOT,OUT)).filter(n=>/\.(stdout|stderr)\.log$/.test(n)).map(n=>`${OUT}/${n}`);
 const semantics=fs.readdirSync(path.join(ROOT,OUT,'final-accepted-layout')).filter(n=>n.endsWith('.semantics.txt')).map(n=>`${OUT}/final-accepted-layout/${n}`);
 const files=[...logs,...semantics];const hits=[];
 const patterns=[/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g,/\bsk_live_[A-Za-z0-9]{16,}/g,/\beyJ[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\b/g];
 for(const file of files){const s=fs.readFileSync(path.join(ROOT,file),'utf8');patterns.forEach((re,i)=>{const count=[...s.matchAll(re)].length;if(count)hits.push({file,pattern:i,count});});}
 write('secret-scan.json',{decision:hits.length?'REVIEW_REQUIRED':'PASS',at:new Date().toISOString(),files:files.map(ref),hits,
  scope:'High-confidence private-key/live-token/JWT scan of all command logs and112 final semantics; visual fixture content reviewed. Not an exhaustive PII/security audit.',
  fixture_note:'Names, pet identities, addresses, contact strings and coordinates are declared local synthetic fixture content, not live-user data. No account, backend or cloud accessed.',external_upload:false});
 assert.equal(hits.length,0);console.log(JSON.stringify({scan:'PASS',logs:logs.length,semantics:semantics.length}));
}
if(process.argv[2]==='gate120'){
 verifySources();for(const n of ['acceptance','provenance','cleanup'])assert.equal(read(`${OUT}/${n}-validation.json`).decision,'PASS');
 const a=read(`${OUT}/acceptance-validation.json`);assert.equal(a.families,21);assert.equal(a.default_rows,42);assert.equal(a.targeted_passed,72);assert.equal(a.combined_targeted_passed,171);assert.equal(a.next_day_started,false);
 const audit=command('harness-audit-r1');assert.equal(JSON.parse(audit.stdout).status,'healthy');
 const data={day:120,decision:'PASS',gate:'PROPORTIONAL_SCALING_SUPPORTING_FAMILIES',at:new Date().toISOString(),source_fingerprint:a.source_fingerprint,
  scope:'21 supporting families at360x800 and430x932; Flutter widget/API/map/clock doubles, simulated IME insets',families:21,viewport_rows:42,ime_rows:28,edge_tests:2,targeted_passed:72,combined_targeted_passed:171,
  full_passed:a.full_passed,existing_skip:a.existing_skip,coverage:a.coverage,production_files_changed:1,
  change_strategy:'Reuse existing source-backed constraint/media/token/scroll rules; correct only observed 40dp species hit target to48dp. No whole-screen scaling or unused global helper.',
  dependency:ref('docs/management/gates/D119-EXIT-20261019.json'),
  artifacts:Object.fromEntries(['responsive-matrix.json','scaling-policy-audit.json','source-final.json','production-diff-proof.json','acceptance-validation.json','provenance-validation.json','cleanup-validation.json','visual-review.json','secret-scan.json'].map(n=>[n,ref(`${OUT}/${n}`)])),
  report:ref(REPORT),review:'SELF_CHECK',native:'NOT_RUN',open_defects_in_scope:0,next_day_started:false,
  limits:['One existing backend logout integration skip stays NOT_RUN, not PASS',
   'No new dependency/security/CI audit; unchanged lockfiles/backend/infrastructure. No release approval.',
   'No native Android/iOS/TalkBack/IME/GPS/live map or backend acceptance. Day121 stress,Day122 Android andDay123 iOS remain separate.',
   'Global HarnessAudit healthy; no Day120-specific story ID assigned; no story acceptance claim.',
   'Optional TypeScript LSP unavailable; deterministic Node tests and syntax executed without installing tooling.',
   'Day121 READY_NOT_STARTED; no automatic next-day execution.']};
 fs.writeFileSync(path.join(ROOT,GATE),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({day:120,decision:'PASS',full:a.full_passed,coverage:a.coverage.percent}));
}
if(process.argv[2]==='seal120'){
 const {source}=verifySources();assert.equal(read(GATE).decision,'PASS');
 const walk=p=>fs.readdirSync(path.join(ROOT,p),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(`${p}/${e.name}`):[ref(`${p}/${e.name}`)]);
 const files=[...walk(OUT),...walk('scripts/qa/day120'),...walk('docs/qa/day120'),...DOCS.map(ref),ref(GATE),ref('output-evidence/ui-v033-v034-runtime/day-119/run-20261019-r1/publication-seal.json')];
 files.forEach(verifyArtifact);await new Promise(resolve=>setTimeout(resolve,200));files.forEach(verifyArtifact);
 write('publication-seal.json',{day:120,decision:'PASS',at:new Date().toISOString(),source_fingerprint:source.fingerprint,stable_files:files});
 read(`${OUT}/publication-seal.json`).stable_files.forEach(verifyArtifact);
 console.log(JSON.stringify({publication:'PASS',pins:files.length}));
}
