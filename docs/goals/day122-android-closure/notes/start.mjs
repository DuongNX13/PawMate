import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../../../../scripts/qa/day113/reconcile.mjs';
import {fingerprint} from '../../../../scripts/qa/day116/evidence.mjs';

const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4';
const old='output-evidence/ui-v033-v034-runtime/day-122/onboarding-20261020-r3';
const r2='output-evidence/ui-v033-v034-runtime/day-122/host-20261020-r2';
const out=path.join(ROOT,rel);
assert(!fs.existsSync(out),'Fresh immutable root required');
const files=inventory(),baseline=read(`${old}/baseline.json`);
assert.equal(fingerprint(files),baseline.source_fingerprint,'Production source drift');
let pinCount=0;
for(const root of ['output-evidence/ui-v033-v034-runtime/day-122/run-20261020-r1',r2,old]){
 for(const pin of read(`${root}/publication-seal.json`).files){
  const absolute=path.join(ROOT,pin.path),before=fs.statSync(absolute),hash=crypto.createHash('sha256');
  assert.equal(before.size,pin.bytes,pin.path);
  for await(const chunk of fs.createReadStream(absolute))hash.update(chunk);
  assert.equal(hash.digest('hex'),pin.sha256,pin.path);assert.equal(fs.statSync(absolute).mtimeMs,before.mtimeMs);pinCount++;
 }
}
const production=ref('output-evidence/ui-v033-v034-runtime/day-121/closure-20261020-r2/production-debug.apk');
assert.equal(production.sha256,'90f6150bd3846a8c44df8d0e913f16af7e60cfa18723039b39d91a702493e5bc');
const qa=ref(`${old}/instrumented.apk`);assert.equal(qa.sha256,'bc8694ab01638d055ad4f7c398319bbee494da88e02231b8056f1cdaa98828a1');
const manifest=read(`${old}/acceptance-manifest-visual.json`);
assert.equal(manifest.rows.length,120);assert.equal(new Set(manifest.rows.map(r=>r.id)).size,120);
const standard=manifest.rows.filter(r=>r.id.startsWith('ANDROID-')&&!r.id.startsWith('ANDROID-STRESS-'));
const pending=standard.filter(r=>!['PASS','FAIL'].includes(r.visual));assert.equal(pending.length,88);
fs.mkdirSync(path.join(out,'visual'),{recursive:true});
const save=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
save('baseline.json',{at:new Date().toISOString(),scope:'Day122 TEST-only successor',authority:'User Thực thi after detailed Day122 closure plan',git_head:execFileSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim(),source:files,source_fingerprint:fingerprint(files),historical_pins_verified:pinCount,production_apk:production,qa_onboarding_apk:qa,inputs:[ref(`${old}/acceptance-manifest-visual.json`),ref('docs/qa/day122/DAY122_ENTRY_CONTRACT.md'),ref('docs/goals/day122-android-closure/goal.md')],model_api_calls:0,production_writes:0,day123:'NOT_STARTED'});
const rows=manifest.rows.map(r=>({...r,inherited_manifest:ref(`${old}/acceptance-manifest-visual.json`),diagnostics:r.id==='ANDROID-STRESS-Onboarding'?{status:'CONTINUOUS_CASE_LOG',evidence:ref(`${old}/logcat.txt`)}:{status:'INTERVAL_COVERAGE_UNPROVEN',required_action:'Inspect case interval against captured log; rerun if coverage cannot be linked'},native_interaction:r.id.startsWith('TB-')?'NOT_RUN':'SEPARATE_ORACLE_REQUIRED'}));
save('coverage-map.json',{at:new Date().toISOString(),rows,counts:manifest.counts,limits:'Inherited runtime/visual labels retained separately; not promoted to fresh native interaction or complete diagnostics proof'});
const stress=rows.filter(r=>r.id.startsWith('ANDROID-STRESS-'));
const talkback=rows.filter(r=>r.id.startsWith('TB-'));
save('pending-queue.json',{standard_visual:pending.map(r=>({id:r.id,evidence:r.evidence.filter(e=>e.path.endsWith('.png'))})),stress:stress.map(r=>({id:r.id,next:'Target middle/nested-scroll/CTA capture per approved plan W3'})),talkback:talkback.map(r=>({id:r.id,status:'NOT_RUN',next:'Production-widget QA entry + real service/focus/gesture/video/outcome'})),permission:Array.from({length:5},(_,i)=>({id:`D122-PERM-0${i+1}`,status:'NOT_RUN'})),diagnostics_inspect:rows.filter(r=>r.diagnostics.status==='INTERVAL_COVERAGE_UNPROVEN').map(r=>r.id)});
save('contract.json',{basis:'Frozen Day122 entry contract and approved closure plan',required_responsive_ids:rows.filter(r=>r.id.startsWith('ANDROID-')).map(r=>r.id),required_talkback_ids:talkback.map(r=>r.id),supplemental_permission_ids:Array.from({length:5},(_,i)=>`D122-PERM-0${i+1}`),allowed_effects:['Local QA code/evidence only','Owned emulator5556 settings/data with snapshot and readback restore'],forbidden:['production writes','Supabase/cloud writes','Day123 implementation','sealed historical edits'],max_correction_per_failure_class:1,model_api_calls:0,triage:'P2 provisional must be verified; no visual P0/P1. Preserve open FAIL; no fake PASS. Fix requires separate authorized deviation if needed before Day124.'});
save('w0-validation.json',{decision:'PASS',source_files:files.length,historical_pins_verified:pinCount,standard:{total:105,visual_pass:16,visual_fail:1,pending:88},stress:{total:8,pending:8},talkback:{total:7,pending:7},permission_supplemental:5,acceptance:'BLOCKED',emulator_started:false,day123:'NOT_STARTED'});
console.log(JSON.stringify({root:rel,source:files.length,pins:pinCount,standard_pending:88,stress:8,talkback:7,w0:'PASS',acceptance:'BLOCKED'}));
