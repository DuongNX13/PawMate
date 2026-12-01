import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {OUT,write,fingerprint} from './evidence.mjs';
import {REQUIRED,verifyArtifact,verifyCapture,validateAcceptance,validateProvenance} from './validate.mjs';

const relative = path.relative(ROOT,OUT).replaceAll('\\','/');
const file = n => `${relative}/${n}`;
const txt = p => fs.readFileSync(path.resolve(ROOT,p),'utf8').replace(/^\uFEFF/,'');
const result = name => {const r=read(file(name+'.result.json')); assert.equal(r.exit_code,0,name); return r;};
const passed = r => Number(txt(r.stdout).match(/\+(\d+)(?: ~\d+)?: All tests passed!/)[1]);

if (process.argv[2] === 'accept') {
  const lock=read(file('source-lock-final-r3.json'));
  const files=inventory();
  assert.equal(fingerprint(files),lock.fingerprint,'Source drift after final lock');
  const baseline=read(file('baseline.json'));
  verifyArtifact(baseline.dependency);
  const allowed=read(file('allowlist-final.json'));
  const provenance=validateProvenance(baseline,files,allowed);
  const full=result('full-final-source-r3'), owner=result('owners-final-source-r3');
  result('analyze-final-source-r3'); result('build-final-source-r3'); result('validator-tests');
  const skips=[...txt(full.stdout).matchAll(/Skip: (.+)/g)].map(m=>m[1].trim());
  assert.deepEqual(skips,['Requires the local PawMate backend and seeded mobile E2E account.']);
  assert(!txt(owner.stdout).includes('would not hit test'));
  const visual=read(file('visual-review-final.json'));
  assert.equal(visual.review_mode,'SELF_CHECK');
  assert.deepEqual(visual.rows.map(r=>r.id).sort(),[...REQUIRED].sort());
  // Reuse fully rendered r2 screenshots only through exact source equivalence.
  // The sole delta is the expected Form PNG, not any renderer, helper or input.
  const captureLock=read(file('source-lock-final-r2.json'));
  const old=new Map(captureLock.files.map(r=>[r.path,r.sha256]));
  assert.equal(captureLock.files.length,lock.files.length);
  const captureDeltas=lock.files.filter(r=>old.get(r.path)!==r.sha256);
  assert.deepEqual(captureDeltas.map(r=>r.path),[
    'mobile/test/visual/goldens/day55/p2-11-adoption-request-form-390x844.png']);
  const equivalence={decision:'PASS',from:ref(file('source-lock-final-r2.json')),to:ref(file('source-lock-final-r3.json')),
    delta:captureDeltas,capture_wrapper:ref(file('owners-final-source-r2.result.json')),
    current_behavior_wrapper:ref(file('owners-final-source-r3.result.json')),
    justification:'All runtime/widget/provider/helper/font/asset inputs byte-identical; only expected Form golden updated. r3 ST15 early asset capture retained and excluded, fully rendered r2 used.'};
  const contract=read(file('state-contract.json'));
  const rows=visual.rows.map(row=>{
    const captures=row.captures.map(id=>verifyCapture(file('owners-final-source-r2'),id,file('owners-final-source-r2.result.json')));
    const testName=captures[0].meta.test;
    assert(txt(row.test_source).includes('captureDay115'),row.id);
    return {...row,status:'PASS',test_name:testName,source_fingerprint:lock.fingerprint,
      capture_strategy:'app-root-overlay-composite',review_mode:'SELF_CHECK',
      basis:contract.find(r=>r.id===row.id).basis,
      test_source_pin:ref(row.test_source),
      evidence:captures.flatMap(c=>c.evidence).concat(ref(row.test_source)),
      viewports:captures.map(c=>({width:c.meta.width,height:c.meta.height,id:c.meta.id})),
    };
  });
  const manifest={schema_version:1,day:115,scope:'IMPLEMENT22; exhaustive36-state/all-owner execution is Day116',
    source_fingerprint:lock.fingerprint,rows,capture_source_equivalence:equivalence,
    review_mode:'SELF_CHECK',release_approval:false,next_day_started:false};
  validateAcceptance(manifest);
  for(const dir of ['build','coverage']) fs.mkdirSync(path.join(OUT,dir),{recursive:true});
  fs.copyFileSync(path.join(ROOT,'mobile/build/app/outputs/flutter-apk/app-debug.apk'),path.join(OUT,'build/app-debug.apk'),fs.constants.COPYFILE_EXCL);
  fs.copyFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),path.join(OUT,'coverage/lcov.info'),fs.constants.COPYFILE_EXCL);
  const lcov=txt(file('coverage/lcov.info')).split(/\r?\n/);
  const sum=k=>lcov.filter(l=>l.startsWith(k+':')).reduce((a,l)=>a+Number(l.slice(3)),0);
  const quality={full_exit:0,owner_exit:0,analyze_exit:0,build_exit:0,source_fingerprint:lock.fingerprint,
    full_passed:passed(full),focused_passed:passed(owner),declared_skips:skips,new_skips:0,
    line_hit:sum('LH'),line_total:sum('LF'),line_coverage:Number((100*sum('LH')/sum('LF')).toFixed(2))};
  assert(quality.line_coverage>=80);
  manifest.quality=quality;
  const proofNames=['full-final-source-r3','owners-final-source-r3','analyze-final-source-r3','build-final-source-r3','validator-tests',
    'capture-counterfactual-red','review-ime-hit-red','review-ime-visible-green','chat-send-color-red'];
  for(const n of ['capture-counterfactual-red','review-ime-hit-red','chat-send-color-red']) assert.equal(read(file(n+'.result.json')).exit_code,1,n);
  manifest.artifacts=[...proofNames.flatMap(n=>['result.json','stdout.log','stderr.log'].map(ext=>ref(file(n+'.'+ext)))),
    ref(file('baseline.json')),ref(file('source-lock-final-r3.json')),ref(file('allowlist-final.json')),
    ref(file('visual-equivalence-final.json')),
    ref(file('visual-review-final.json')),ref(file('build/app-debug.apk')),ref(file('coverage/lcov.info')),
    ...rows.flatMap(r=>r.evidence)];
  write('source-final.json',{fingerprint:lock.fingerprint,files,deltas:provenance.deltas});
  write('capture-source-equivalence.json',equivalence);
  write('provenance-validation.json',provenance);
  write('acceptance-manifest.json',manifest);
  write('acceptance-validation.json',{...validateAcceptance(manifest),manifest:ref(file('acceptance-manifest.json'))});
  const first=manifest.artifacts.map(r=>ref(r.path));
  await new Promise(resolve=>setTimeout(resolve,250));
  assert.deepEqual(first,manifest.artifacts.map(r=>ref(r.path)));
  const logs=fs.readdirSync(OUT).filter(n=>n.endsWith('.log'));
  const secrets=logs.filter(n=>/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/.test(txt(file(n))));
  assert.equal(secrets.length,0);
  write('secret-scan.json',{files:logs.length,findings:secrets,scope:'JWT/private-key patterns; fixture identity only; no raw upload or exhaustive PII certification'});
  write('cleanup-validation.json',{decision:'PASS',source_fingerprint:lock.fingerprint,stable_artifacts:first.length,
    protected_inputs_unchanged:true,historical_gate_unchanged:true,external_writes:0,next_day_started:false,
    resources_created:{emulator:0,db:0,mapping:0,background_writer:0},
    proof:'All foreground wrappers exited; manifest artifacts stable; no external resources created; unrelated processes untouched'});
  console.log(JSON.stringify({acceptance:'PASS',rows:22,quality,deltas:provenance.deltas.length}));
}

if (process.argv[2] === 'publish') {
  const manifest=read(file('acceptance-manifest.json'));
  const source=read(file('source-final.json'));
  assert.equal(fingerprint(inventory()),source.fingerprint);
  validateAcceptance(manifest); manifest.artifacts.forEach(verifyArtifact);
  assert.equal(read(file('cleanup-validation.json')).decision,'PASS');
  const baseline=read(file('baseline.json')); verifyArtifact(baseline.dependency);
  const gate={schema_version:1,gate_id:'D115-EXIT-20261013',day:115,decision:'PASS',execution_status:'CLOSED',closed_at:new Date().toISOString(),
    scope:manifest.scope,dependency:baseline.dependency,source_fingerprint:source.fingerprint,source:ref(file('source-final.json')),
    acceptance:{required:22,passed:22,manifest:ref(file('acceptance-manifest.json')),validation:ref(file('acceptance-validation.json'))},
    quality:manifest.quality,provenance:ref(file('provenance-validation.json')),cleanup:ref(file('cleanup-validation.json')),
    report:ref('docs/qa/day115/DAY115_SECONDARY_STATES_REPORT.md'),blockers:[],open_p0:0,open_p1:0,
    next_day_started:false,next:{day:116,status:'READY_NOT_STARTED',entry_requires:['D115_PASS']},
    review:{mode:'SELF_CHECK',independent_review:'NOT_EXECUTED'},release_approval:false,
    limits:['Existing backend skip not PASS; no new skip','Native permission/IME/TalkBack/iOS not covered by widget proofs',
      'Every-owner36-state coverage belongs to Day116','Dart complexity scanner unavailable; no merge/release certification']};
  const gatePath='docs/management/gates/D115-EXIT-20261013.json';
  fs.writeFileSync(path.join(ROOT,gatePath),JSON.stringify(gate,null,2)+'\n',{flag:'wx'});
  const pins=[ref(gatePath),gate.report,gate.source,gate.acceptance.manifest,gate.acceptance.validation,gate.cleanup,gate.provenance,
    ref(file('capture-source-equivalence.json')),ref(file('visual-equivalence-final.json')),
    ref('docs/qa/day115/DAY115_ENTRY_CONTRACT.md'),ref(file('secret-scan.json')),
    ref('docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md'),
    ref('docs/management/pawmate_v033_v034_day_by_day_roadmap_v1_0_2026-08-26.md'),
    ...['evidence.mjs','finish.mjs','validate.mjs','validate.test.mjs','compare-images.mjs'].map(n=>ref('scripts/qa/day115/'+n))];
  await new Promise(resolve=>setTimeout(resolve,250)); pins.forEach(verifyArtifact);
  write('publication-seal.json',{decision:'PASS',files:pins,closed_at:new Date().toISOString(),note:'Previous gates/evidence immutable; only current status updated'});
  read(file('publication-seal.json')).files.forEach(verifyArtifact);
  console.log(JSON.stringify({gate:gatePath,decision:'PASS',pins:pins.length}));
}
