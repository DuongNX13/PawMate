import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT, read, ref, inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel = 'output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r7';
const out = path.join(ROOT, rel);
assert(!fs.existsSync(out), 'Fresh local wiring tranche only; do not reset history');
const baseline = read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const original = inventory().filter(pin => baseline.source.some(old => old.path === pin.path));
assert.equal(original.length, 852);
assert.equal(fingerprint(original), baseline.source_fingerprint);
fs.mkdirSync(path.join(out, 'rollback'), {recursive: true});
const files = ['scripts/qa/day122-closure/local-journey.mjs',
  'mobile/integration_test/day122_closure_checkpoint.dart'];
for (const file of files) fs.copyFileSync(path.join(ROOT, file),
  path.join(out, 'rollback', path.basename(file)), fs.constants.COPYFILE_EXCL);
fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify({at: new Date().toISOString(),
  purpose: 'Local native-metrics/stage transport wiring; not a native retry',
  task: 'T003', native_dispatches: 0, builds: 0, model_api_calls: 0,
  correction_policy: 'One evidence-based correction per distinct failure; preserve first failure',
  protected_files: 852, protected_fingerprint: fingerprint(original),
  preimages: files.map(ref), historical_manifests: [
    'output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r5/manifest.json',
    'output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r6/manifest.json',
  ].map(ref), day122: 'BLOCKED', day123: 'NOT_STARTED'}, null, 2) + '\n', {flag: 'wx'});
console.log(JSON.stringify({baseline: ref(`${rel}/baseline.json`), native_dispatches: 0}));
