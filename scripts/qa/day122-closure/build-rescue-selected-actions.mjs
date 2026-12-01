import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {ROOT, ref} from '../day113/reconcile.mjs';

const template = ref('scripts/qa/day122-closure/build-rescue-stress-r62.mjs');
assert.equal(template.sha256, '8855c37fe6fb9c4dc1277db329fdf902b1781fb6da6f2e67db1e5a3e1cce50a8');
const body = fs.readFileSync(path.join(ROOT, template.path),'utf8').replace(/\r\n/gu, '\n');
const source = body.replaceAll('r62-build', 'rescue-selected-actions-build')
  .replace('day122_closure_rescue_stress_qa_app.dart', 'day122_rescue_selected_actions_app.dart')
  .replace('RescueExpanded/Selected, canonical longContent fixture', 'Rescue Selected actions, same case ID from marker to detail');
assert(source.includes('closure-20261118-rescue-selected-actions-build') && !source.includes('r62-build'));
const result = spawnSync(process.execPath, ['--input-type=module','-'], {
  cwd:import.meta.dirname,input:source,stdio:['pipe','inherit','inherit'],windowsHide:true,
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
