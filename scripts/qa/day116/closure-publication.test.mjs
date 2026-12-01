import assert from 'node:assert/strict';
import test from 'node:test';
import {validateProgress} from './closure-publication.mjs';
import {PRODUCT} from './closure.mjs';
const pin={path:'fixture',bytes:1,sha256:'a'.repeat(64)};
const fixture=()=>({day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',next_day_started:false,source_fingerprint:'b'.repeat(64),
  counts:{total:150,tested:85,not_applicable_verified:5,review_required:59,reconciliation_required:1},open_binding_count:60,defects:['D116-P02'],
  quality:{full:{exit_code:1,passed:1005,failed:['D116 C05 actual Rescue nav glyphs at 320 text1.3'],skipped:['existing']},analyze:{exit_code:0},build:{exit_code:0}},
  native:'NOT_RUN',review:'SELF_CHECK',production_allowlist:[PRODUCT],nav_fix_authority:'NOT_APPROVED',
  acceptance:pin,provenance:pin,cleanup:pin,report:pin,defect_report:pin,checkpoint:pin,apk:pin});
test('valid BLOCKED publication never grants Day PASS',()=>assert.equal(validateProgress(fixture()).day_acceptance,'BLOCKED'));
for(const [name,mutate] of [
  ['false PASS',g=>g.decision='PASS'],['advance Day',g=>g.next_day_started=true],
  ['erase pending',g=>g.open_binding_count=0],['false full green',g=>g.quality.full.exit_code=0],
  ['invent native',g=>g.native='PASS'],['invent independent',g=>g.review='INDEPENDENT'],
  ['missing APK',g=>delete g.apk],['expand authority',g=>g.nav_fix_authority='APPROVED'],
])test(`reject ${name}`,()=>{const g=fixture();mutate(g);assert.throws(()=>validateProgress(g));});
