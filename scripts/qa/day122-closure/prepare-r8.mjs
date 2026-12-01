import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT, read, ref, inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel = 'output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r8';
const out = path.join(ROOT, rel);
assert(!fs.existsSync(out), 'Fresh bounded native-adapter tranche required');
assert(!fs.existsSync(path.join(ROOT, 'mobile/.day122-closure-flutter.lock')));
const old = read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const source = inventory().filter(file => old.source.some(pin => pin.path === file.path));
assert.equal(source.length, 852); assert.equal(fingerprint(source), old.source_fingerprint);
fs.mkdirSync(path.join(out, 'rollback'), {recursive: true});
const preimages = ['mobile/integration_test/day122_closure_journey_native_test.dart',
  'mobile/integration_test/day122_closure_stages.dart', 'mobile/test/qa/day122_closure_stage_test.dart',
  'scripts/qa/day122-closure/DeviceCanary.ps1', 'scripts/qa/day122-closure/isolated-build.mjs',
  'scripts/qa/day122-closure/local-journey.mjs'];
for (const file of preimages) fs.copyFileSync(path.join(ROOT, file),
  path.join(out, 'rollback', path.basename(file)), fs.constants.COPYFILE_EXCL);
fs.writeFileSync(path.join(out, 'contract.json'), JSON.stringify({at: new Date().toISOString(),
  authority: 'User: continue Day122 to completion; existing TEST-only contract',
  purpose: 'New seven-journey native-render adapter; not reopening R5 or relabeling widget actions as TalkBack',
  protected_files: 852, source_fingerprint: fingerprint(source), preimages: preimages.map(ref),
  historical_manifests: [5, 6, 7].map(n => ref(`output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r${n}/manifest.json`)),
  max_builds: 1, max_build_repairs: 0, max_boots: 1, max_native_entries: 14,
  native_order: 'Home/Pet canary first, only distinct journeys/viewports after clean canary; no implicit retries',
  max_native_corrections: 0, max_model_api_calls: 0,
  stop: 'First build/native/packaging error, source drift, unsafe cleanup, product defect or exhausted limit',
  scope: 'QA sources/scripts/evidence only; no production/cloud/dependency/toolchain mutation',
  rollback: 'Original protected source/cache untouched; retain source preimages; read-only AVD + settings restore/readback and owned PID cleanup',
  day122: 'BLOCKED', day123: 'NOT_STARTED'}, null, 2) + '\n', {flag: 'wx'});
console.log(JSON.stringify({prepared: rel, protected_files: source.length, native_dispatched: false}));
