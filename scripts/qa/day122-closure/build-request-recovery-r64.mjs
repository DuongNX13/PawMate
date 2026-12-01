import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, ref, read } from '../day113/reconcile.mjs';

const prior = 'output-evidence/ui-v033-v034-runtime/day-122/remaining-stress-r63-20261118.json';
assert.equal(ref(prior).sha256, '8b62e587087b67017ba6017eb4c2aa534398534c258ffd53bd904a05271e0612');
const previous = read(prior);
assert.deepEqual([previous.decision, previous.day123], ['BLOCKED', 'NOT_STARTED']);
const template = ref('scripts/qa/day122-closure/build-rescue-stress-r62.mjs');
assert.equal(template.sha256, '8855c37fe6fb9c4dc1277db329fdf902b1781fb6da6f2e67db1e5a3e1cce50a8');
const target = 'integration_test/day122_closure_request_recovery_qa_app.dart';
const imports = 'integration_test/day122_closure_remaining_stress_qa_app.dart';
const priorBuild = read(previous.build.path);
assert.deepEqual(ref(`mobile/${imports}`), priorBuild.target);
let code = fs.readFileSync(path.join(ROOT, template.path), 'utf8').replace(/\r\n/gu, '\n')
  .replaceAll('r62-build', 'r64-build')
  .replace('integration_test/day122_closure_rescue_stress_qa_app.dart', target);
const start = code.indexOf('const baseTarget'), end = code.indexOf('assert.ok(!fs.existsSync(out)');
assert.ok(start >= 0 && end > start);
code = code.slice(0,start) + `
const stressContract=ref('mobile/integration_test/day122_android_stress_test.dart');
assert.deepEqual(stressContract,${JSON.stringify(priorBuild.stressContract)});
const fixture=[
  'mobile/lib/features/adoption/presentation/my_adoption_requests_screen.dart',
  'mobile/lib/features/adoption/application/my_adoption_requests_provider.dart',
  'mobile/lib/core/widgets/pawmate_state_view.dart',
].map(ref);
for(const item of fixture) assert.deepEqual(item,baseline.source.find(pin=>pin.path===item.path));
` + code.slice(end);
code = code.replace('target,baseTarget,part,fake', `target,${JSON.stringify(imports)}`)
  .replace('fixture_part:ref(`mobile/${part}`),', `fixture_part:${JSON.stringify(priorBuild.target)},`)
  .replace('RescueExpanded/Selected, canonical longContent fixture, native Android 320x568 font 2.0',
    'My Adoption Requests: empty, recoverable error, offline fixture only; Android 320x568 OS font 2.0');
assert.ok(!code.includes('baseTarget') && !code.includes('${part}'));
const child = spawnSync(process.execPath, ['--input-type=module', '-'], {
  cwd: import.meta.dirname, input: code, stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true,
});
if (child.error) throw child.error;
process.exitCode = child.status ?? 1;
