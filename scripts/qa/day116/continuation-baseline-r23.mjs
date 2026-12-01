import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {ROOT, inventory, read, ref} from '../day113/reconcile.mjs';
import {fingerprint} from './evidence.mjs';

const out = 'output-evidence/ui-v033-v034-runtime/day-116/closure-20261019-r23';
assert(!fs.existsSync(path.join(ROOT, out)), 'Fresh continuation required');
const previous = 'output-evidence/ui-v033-v034-runtime/day-116/closure-20261016-r22';
const results = ['loading-red-r22', 'loading-green-r22', 'entry-verified-r22',
  'partial-media-counterfactual-final-r22', 'owner-entry-outcomes-r22', 'pet-empty-valid-r22'];
const history = results.map(name => ({artifact: ref(`${previous}/${name}.result.json`),
  result: read(`${previous}/${name}.result.json`)}));
const files = inventory();
const preimages = [
  'mobile/lib/features/health_hub/presentation/health_hub_screen.dart',
  'mobile/lib/features/onboarding/presentation/onboarding_screen.dart',
  'mobile/lib/features/rescue/application/rescue_create_provider.dart',
  'mobile/test/features/preferences/day60_health_preferences_screen_test.dart',
  'mobile/test/core/widgets/day114_bottom_nav_layout_test.dart',
  'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md',
].map(p => {
  const dest = `${out}/before/${p}`;
  fs.mkdirSync(path.dirname(path.join(ROOT, dest)), {recursive: true});
  fs.copyFileSync(path.join(ROOT, p), path.join(ROOT, dest), fs.constants.COPYFILE_EXCL);
  return {source: ref(p), snapshot: ref(dest)};
});
fs.writeFileSync(path.join(ROOT, out, 'baseline.json'), JSON.stringify({
  at: new Date().toISOString(), git_head: execFileSync('git', ['rev-parse', 'HEAD'], {cwd: ROOT, encoding: 'utf8'}).trim(),
  files, source_fingerprint: fingerprint(files), preimages, history,
  predecessor_status: 'R22 UNSEALED; retain original outcomes, not a historical PASS',
  authorization: 'Existing Day116 completion and ledger D116-P12/P13/P14; no new business scope',
  next_day_started: false,
}, null, 2) + '\n', {flag: 'wx'});
console.log(JSON.stringify({baseline: 'PASS', out, files: files.length, results: history.length}));
