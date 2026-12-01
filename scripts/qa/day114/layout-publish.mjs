import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,ref,read,inventory} from '../day113/reconcile.mjs';
import {OUT,write,digest} from './layout-evidence.mjs';
import {validate,checkPin} from './acceptance.mjs';
import {validateGlyphs} from './layout-validation.mjs';

const source=read(path.join(OUT,'source-final.json'));
assert.equal(digest(inventory()),source.fingerprint);
const manifest=read(path.join(OUT,'acceptance-manifest.json'));
const accepted=validate(manifest);
const layout=read(path.join(OUT,'layout-validation.json'));
assert.equal(layout.decision,'PASS');
for(const proof of layout.glyph_proofs) {
  checkPin(proof.metrics);validateGlyphs(read(proof.metrics.path),{safeBottom:proof.safe_bottom});
}
const cleanup=read(path.join(OUT,'cleanup-validation.json'));
assert.equal(cleanup.decision,'PASS');assert.equal(cleanup.nav_mutant_restored,true);
const baseline=read(path.join(OUT,'baseline.json'));
checkPin(baseline.historical_gate);checkPin(baseline.nav_before);baseline.protected.forEach(checkPin);
const priorGate=read(baseline.historical_gate.path);
checkPin(priorGate.report);checkPin(priorGate.dependency);
const logs=fs.readdirSync(OUT).filter(n=>/\.log$/.test(n));
const findings=logs.filter(n=>/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/.test(fs.readFileSync(path.join(OUT,n),'utf8')));
assert.equal(findings.length,0);
write('secret-scan.json',{files:logs.length,findings,scope:'Private-key/JWT patterns in retained command logs; synthetic test identities, not exhaustive PII certification; no raw evidence uploaded'});
const gate={schema_version:1,gate_id:'D114-EXIT-20261013',day:114,decision:'PASS',execution_status:'CLOSED',
  closed_at:new Date().toISOString(),scope:'StageF core contextual states ST01..14 IMPLEMENT',
  dependency:priorGate.dependency,supersedes_verdict_only:baseline.historical_gate,
  source_fingerprint:source.fingerprint,source:ref(path.join(OUT,'source-final.json')),
  acceptance:{required:14,passed:14,manifest:ref(path.join(OUT,'acceptance-manifest.json')),
    validation:ref(path.join(OUT,'acceptance-validation.json'))},
  quality:manifest.quality,layout:ref(path.join(OUT,'layout-validation.json')),
  cleanup:ref(path.join(OUT,'cleanup-validation.json')),equivalence:ref(path.join(OUT,'source-equivalence.json')),
  report:ref('docs/qa/day114/DAY114_NAV_LAYOUT_CLOSURE_REPORT.md'),
  findings_resolved:[{id:'D114-LAYOUT-01',resolution:'FALSE_POSITIVE',production_change:false,
    basis:'Actual glyph and paragraph bounds, full scale2, safe0&34, real font, touch targets; normal pixel equality; counterfactual detects true clipping'}],
  blockers:[],open_p0:0,open_p1:0,next_day_started:false,
  next:{day:115,status:'READY_NOT_STARTED',entry_requires:['D114_PASS']},
  review:{mode:'SELF_CHECK',independent_review:'NOT_EXECUTED'},
  limits:['One existing conditional backend skip is not counted PASS',
    'Native Android/iOS/systemIME/TalkBack and every-owner matrix not covered by widget proof',
    'Dart complexity scanner unavailable; no global merge/release quality certification'],
  release_approval:false};
const gatePath=path.join(ROOT,'docs/management/gates/D114-EXIT-20261013.json');
fs.writeFileSync(gatePath,JSON.stringify(gate,null,2)+'\n',{flag:'wx'});
assert.equal(read(gatePath).decision,'PASS');assert.deepEqual(read(gatePath).blockers,[]);
const files=[ref(gatePath),gate.report,gate.source,gate.layout,gate.cleanup,gate.equivalence,
  gate.acceptance.manifest,gate.acceptance.validation,
  ref('docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md'),
  ref('docs/management/pawmate_v033_v034_day_by_day_roadmap_v1_0_2026-08-26.md'),
  ref('docs/qa/day114/DAY114_NAV_LAYOUT_INCIDENTS.md'),
  ref('Knowledge log/knowledge_15-20_13-10-2026.md'),
  ref(path.join(OUT,'secret-scan.json')),
  ...['layout-evidence.mjs','layout-validation.mjs','layout-validation.test.mjs','layout-close.mjs','layout-publish.mjs'].map(n=>ref('scripts/qa/day114/'+n))];
await new Promise(r=>setTimeout(r,250));files.forEach(checkPin);
write('publication-seal.json',{decision:'PASS',files,closed_at:new Date().toISOString(),
  note:'Historical blocked gate/report/evidence unchanged; current ledger/roadmap deliberately updated by additive current status'});
read(path.join(OUT,'publication-seal.json')).files.forEach(checkPin);
console.log(JSON.stringify({gate:'PASS',state_rows:accepted.passed,layout:'PASS',cleanup:'PASS',sealed:files.length,day115_started:false}));
