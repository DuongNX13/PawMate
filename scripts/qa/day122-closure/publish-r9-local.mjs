// Freeze only the local preparation tranche. Does not renew native authority.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r9';
const out=path.join(ROOT,rel), verification=read(`${rel}/local-verification.json`);
const check=pin=>assert.deepEqual(ref(pin.path),pin,`Changed ${pin.path}`);
assert(!fs.existsSync(path.join(out,'local-manifest.json')),'No overwriting published local evidence');
assert(!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')),'Flutter writer active');
assert.equal(verification.decision,'PASS_LOCAL_INSTRUMENTATION_ONLY');
assert.equal(verification.acceptance,'BLOCKED');
assert.equal(verification.new_native_executions,0);
verification.inputs.forEach(check);verification.evidence.forEach(check);
verification.historical_manifests.forEach(check);
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const pins=inventory().filter(pin=>baseline.source.some(old=>old.path===pin.path));
assert.equal(pins.length,852);assert.equal(fingerprint(pins),verification.protected_source.fingerprint);
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()
 ?walk(path.join(dir,entry.name)):[path.join(dir,entry.name)]);
const artifacts=[...walk(path.join(out,'local')),...walk(path.join(out,'rollback')),
 path.join(out,'contract.json'),path.join(out,'local-verification.json')].sort().map(ref);
const sensitive=/(?:AKIA[0-9A-Z]{16}|sb_secret_[A-Za-z0-9_-]+|-----BEGIN [^-]*PRIVATE KEY-----|Bearer [A-Za-z0-9._-]{30,})/;
for(const pin of artifacts)assert(!sensitive.test(fs.readFileSync(path.join(ROOT,pin.path),'utf8')),'Potential credential; do not publish');
await new Promise(resolve=>setTimeout(resolve,200));artifacts.forEach(check);
const outside=['docs/qa/day122/DAY122_CLOSURE_R9_LOCAL_20261021.md','docs/goals/day122-android-closure/state.yaml',
 'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md','scripts/qa/day122-closure/verify-r9-local.mjs',
 'scripts/qa/day122-closure/publish-r9-local.mjs'].map(ref);
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
write('local-manifest.json',{at:new Date().toISOString(),scope:'R9_LOCAL_PREPARATION_ONLY',artifacts,
 outside_run_snapshot_refs:outside,acceptance:'BLOCKED',cleanup:'NO_NEW_DEVICE_MUTATION',
 historical_r8_cleanup:'INCONCLUSIVE',native_authority:'PENDING',writer_stability_checked:true,
 secret_scan:'Bounded credential patterns only; no upload or full PII audit'});
const manifest=ref(`${rel}/local-manifest.json`);check(manifest);artifacts.forEach(check);
write('local-publication-validation.json',{at:new Date().toISOString(),decision:'PASS_LOCAL_PUBLICATION_ONLY',
 manifest,artifacts:artifacts.length,source_files:852,acceptance:'BLOCKED',day123:'NOT_STARTED'});
console.log(JSON.stringify({manifest,artifacts:artifacts.length,acceptance:'BLOCKED'}));
