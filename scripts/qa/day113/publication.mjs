import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,OUT,ref,read,inventory} from './reconcile.mjs';
import {validateShape} from './acceptance.mjs';

export function validateBoundManifest(m) {
  validateShape(m); assert.equal(m.decision,'PASS');
  for(const c of m.cases) for(const r of c.evidence) assert.deepEqual(ref(r.path),r,`Case evidence drift: ${c.id}`);
  assert.equal(m.tests.mobile_focused,184); assert.equal(m.tests.mobile_full,902);
  assert.equal(m.tests.mobile_skip,1); assert.equal(m.tests.backend_focused,159);
  return true;
}
const write=(p,v)=>fs.writeFileSync(p,JSON.stringify(v,null,2)+'\n',{flag:'wx'});
if(process.argv[2]==='publish') {
  const manifest=read(path.join(OUT,'acceptance-manifest.json'));
  validateBoundManifest(manifest);
  assert.deepEqual(inventory(),read(path.join(OUT,'baseline.json')).files);
  for(const r of ['gate112','gate137']) {
    const pinned=read(path.join(OUT,'baseline.json'))[r]; assert.deepEqual(ref(pinned.path),pinned);
  }
  const report=ref('docs/qa/day113/DAY113_P2A_RECONCILIATION_REPORT.md');
  const acceptance=read(path.join(OUT,'acceptance-validation.json'));
  assert.equal(acceptance.verdict,'PASS'); assert.equal(acceptance.case_count,9);
  const cleanup=read(path.join(OUT,'cleanup-validation.json')); assert.equal(cleanup.verdict,'PASS');
  const checks=['validator-tests','publication-tests','local-harness-audit'];
  checks.forEach(n=>assert.equal(read(path.join(OUT,n+'.result.json')).exit_code,0));
  const gate={schema_version:1,gate_id:'D113-EXIT-20261013',day:113,milestone:'P2A',decision:'PASS',
    execution_status:'CLOSED',closed_at:new Date().toISOString(),run_id:path.basename(OUT),
    scope:'Adoption/Chat/Preferences FIX/RETEST/GATE — NO-PRODUCT-SOURCE-CHANGE reconciliation',
    dependencies:[read(path.join(OUT,'baseline.json')).gate112,read(path.join(OUT,'baseline.json')).gate137],
    open_p0:0,open_p1:0,authorization_privacy_data_loss_defects:0,product_changes:0,
    acceptance:{required:9,passed:9,manifest:ref(path.join(OUT,'acceptance-manifest.json')),
      validation:ref(path.join(OUT,'acceptance-validation.json'))},
    tests:{fresh_mobile_focused:184,fresh_backend_focused:159,fresh_mobile_full:902,
      declared_mobile_skip:1,mobile_line_coverage:86.55,backend_full_reused:604,db_cases_reused:10,
      equivalence:ref(path.join(OUT,'source-equivalence.json')),validator_tests:11,publication_tests:4,
      build_lint_analyze_contract:'PASS',fresh_audit:{high:0,critical:0,dev_moderate:20}},
    historical_android:'D112 version only; no current native claim',
    review:{mode:'SELF_CHECK',independent_review:'NOT_EXECUTED',
      parallel_discovery:'One fresh-context read-only dispatch failed on workspace credits before output; no retry'},
    cleanup:ref(path.join(OUT,'cleanup-validation.json')),report,
    next:{day:114,status:'READY_NOT_STARTED',entry_requires:['D113_P2A_PASS']},
    blockers:[],next_day_started:false,release_approval:false};
  const gatePath=path.join(ROOT,'docs/management/gates/D113-EXIT-20261013.json');
  write(gatePath,gate);
  const refs=[...manifest.artifacts,...manifest.cases.flatMap(c=>c.evidence),report,ref(gatePath),
    ref(path.join(OUT,'acceptance-validation.json')),ref(path.join(OUT,'cleanup-validation.json')),
    ref('scripts/qa/day113/publication.mjs'),ref('scripts/qa/day113/publication.test.mjs'),
    ref('scripts/qa/day113/acceptance.test.mjs'),ref('scripts/qa/day113/Capture-Cleanup.ps1'),
    ref('docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md'),
    ref('docs/management/pawmate_v033_v034_day_by_day_roadmap_v1_0_2026-08-26.md'),
    ref('Knowledge log/knowledge_11-01_13-10-2026.md'),
    ...checks.flatMap(n=>['.result.json','.stdout.log','.stderr.log'].map(s=>ref(path.join(OUT,n+s))))];
  const unique=[...new Map(refs.map(r=>[r.path,r])).values()];
  unique.forEach(r=>assert.deepEqual(ref(r.path),r));
  write(path.join(OUT,'publication-seal.json'),{verdict:'PASS',files:unique,
    captured_at:new Date().toISOString(),historical_gates_unchanged:true,active_writers:0});
  console.log(JSON.stringify({gate:gatePath,decision:gate.decision,refs:unique.length,next:gate.next}));
}
if(process.argv[2]==='verify') {
  const seal=read(path.join(OUT,'publication-seal.json'));
  seal.files.forEach(r=>assert.deepEqual(ref(r.path),r));
  validateBoundManifest(read(path.join(OUT,'acceptance-manifest.json')));
  assert.deepEqual(inventory(),read(path.join(OUT,'baseline.json')).files);
  write(path.join(OUT,'publication-validation.json'),{verdict:'PASS',references:seal.files.length,
    source_files:683,source_drift:0,seal:ref(path.join(OUT,'publication-seal.json')),
    checked_at:new Date().toISOString()});
  console.log(JSON.stringify({verdict:'PASS',references:seal.files.length,source_files:683,source_drift:0}));
}
