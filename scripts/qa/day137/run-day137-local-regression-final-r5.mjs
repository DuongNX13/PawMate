import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { sha256 } from './validate-day137-pack.mjs';

const root = path.resolve(import.meta.dirname, '../../..');
const base = 'output-evidence/security/day137/';
const out = path.join(root, base, 'd137-acceptance-local-20261002-r1');
const write = (name, value) => fs.writeFileSync(path.join(out, name), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const ref = relative => {
  const bytes = fs.readFileSync(path.join(root, relative));
  return { path: relative, bytes: bytes.length, sha256: sha256(bytes) };
};
const tests = fs.readdirSync(path.join(root, 'scripts/qa/day137')).filter(n => n.endsWith('.test.mjs')).sort()
  .map(n => 'scripts/qa/day137/' + n);
const args = ['--test', '--test-reporter=tap', '--experimental-test-coverage',
  '--test-coverage-include=**/validate-day137-completion-r5.mjs',
  '--test-coverage-include=**/inventory-day137-fields.mjs',
  '--test-coverage-include=**/aggregate-day137-acceptance-r5.mjs', ...tests];
const stdout = fs.openSync(path.join(out, 'final-local-tests.stdout.log'), 'wx');
const stderr = fs.openSync(path.join(out, 'final-local-tests.stderr.log'), 'wx');
const env = { ...process.env }; delete env.D137_COMPLETION_MUTATION; delete env.D137_FIELD_INVENTORY_MUTATION;
const startedAt = new Date().toISOString();
const result = spawnSync(process.execPath, args, { cwd: root, env, stdio: ['ignore', stdout, stderr], timeout: 60000 });
fs.closeSync(stdout); fs.closeSync(stderr);
write('final-local-command.json', { command: [process.execPath, ...args], cwd: root, startedAt,
  endedAt: new Date().toISOString(), exitCode: result.status, timedOut: result.error?.code === 'ETIMEDOUT' });
assert.equal(result.status, 0);
const log = fs.readFileSync(path.join(out, 'final-local-tests.stdout.log'), 'utf8');
const count = key => Number(log.match(new RegExp('# ' + key + ' (\\d+)'))?.[1]);
assert(count('pass') === 180 && count('fail') === 0 && count('skipped') === 0);
const totals = log.match(/# all files\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)/);
assert(totals, 'COVERAGE_ARTIFACT_REQUIRED');
const coverage = { lines: Number(totals[1]), branches: Number(totals[2]), functions: Number(totals[3]) };
assert(coverage.lines >= 80, 'NEW_PURE_HARNESS_LINE_COVERAGE');
write('final-local-validation.json', { verdict: 'PASS_LOCAL_HARNESS_ONLY', tests: count('pass'), failed: 0, skipped: 0,
  coverage, coverageScope: ['aggregate-day137-acceptance-r5.mjs', 'inventory-day137-fields.mjs', 'validate-day137-completion-r5.mjs'],
  notFullBackendCoverage: true, productionChanged: false, runtimeCalls: 0, cloudCalls: 0 });

const stateRef = ref(base + 'd137-preflight-20261002-r6/state-contract.json');
const state = JSON.parse(fs.readFileSync(path.join(root, stateRef.path), 'utf8'));
const rows = state.stateFamilies.flatMap(f => f.states.map(s => ({ family: f.id, state: s,
  requiredOracle: f.oracle, applicability: 'REQUIRES_SOURCE_RECONCILIATION_NOT_CARTESIAN_PRODUCT',
  verdict: 'NOT_FULLY_RECONCILED', note: 'A named state is not a test count; inspected subset proof may exist.' })));
assert.equal(rows.length, 59);
write('state-family-gap-audit.json', { kind: 'DAY137_ACCEPTANCE_GAPS_NOT_EXECUTION', sourceFingerprint: state.sourceFingerprint,
  stateContract: stateRef, stateCount: 59, familyCount: 8, baselineStatusRows: 325, baselineExplicitFieldBindings: 0,
  fullStateContractComplete: false, rows, priorityPersistenceRecipes: [
    { id: 'HEALTH_UPDATE_EXACT_ROW', role: 'owner_adopter', method: 'PUT', route: '/pets/:petId/health-records/:recordId',
      basis: ref('backend/scripts/day137-final-cross-role-proof-r2.ts'), priorCase: 'D137-HEALTH-UPDATE-OWNER',
      priorSql: ref(base + 'd137-local-20261002-r11/D137-HEALTH-UPDATE-OWNER-sql.json'),
      expected: { title: 'Updated checkup', pet_id: 'FIXTURE.petId', created_by_user_id: 'FIXTURE.ownerUserId', deleted_at: null },
      queryRecipe: 'SELECT id, pet_id, created_by_user_id, title, deleted_at FROM health_records WHERE id = $1::uuid',
      required: 'Freeze fixture/resource IDs before request; SELECT independently after response; exactly one intended row, exact payload values, owner/parent unchanged; retain rejected full-table equality oracle.',
      status: 'MISSING_PERSISTED_FIELD_PROJECTION_NOT_PRODUCT_DEFECT' },
    { id: 'REMINDER_UPDATE_EXACT_ROW', role: 'owner_adopter', method: 'PATCH', route: '/pets/:petId/reminders/:reminderId',
      basis: ref('backend/scripts/day137-final-cross-role-proof-r2.ts'), priorCase: 'D137-REMINDER-UPDATE-OWNER',
      priorSql: ref(base + 'd137-local-20261002-r11/D137-REMINDER-UPDATE-OWNER-sql.json'),
      expected: { title: 'Updated reminder', pet_id: 'FIXTURE.petId', created_by_user_id: 'FIXTURE.ownerUserId', deleted_at: null },
      queryRecipe: 'SELECT id, pet_id, created_by_user_id, title, status, snoozed_until, deleted_at FROM reminders WHERE id = $1::uuid',
      required: 'Bind current title/status/snoozedUntil to each independent mutation request, not response-only or aggregate hash. Separate update/snooze/done/deleted states using source-valid transitions.',
      status: 'MISSING_PERSISTED_FIELD_PROJECTION_NOT_PRODUCT_DEFECT' },
  ], nextStep: 'Reconcile applicability and concrete field/effect recipes per baseline/state using production source. Bind existing valid raw proof where possible; fresh local SQL projection only for genuine gaps. Do not rerun provider positives or spend closed cloud envelope.' });
console.log(JSON.stringify({ verdict: 'PASS_LOCAL_HARNESS_ONLY', tests: count('pass'), coverage,
  stateFamilyRecipes: 'PARTIAL', runtimeCalls: 0, cloudCalls: 0 }));
