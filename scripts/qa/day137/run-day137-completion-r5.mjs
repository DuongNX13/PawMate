import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '../../..');
const out = path.join(root, 'output-evidence/security/day137/d137-acceptance-local-20261002-r1');
const commandsPath = path.join(out, 'completion-commands.json');
assert(fs.existsSync(path.join(out, 'summary.json')) && !fs.existsSync(commandsPath));
const records = [];
const run = (id, args, expectedExit, mutation) => {
  const stdout = fs.openSync(path.join(out, id + '.stdout.log'), 'wx');
  const stderr = fs.openSync(path.join(out, id + '.stderr.log'), 'wx');
  const env = { ...process.env };
  delete env.D137_COMPLETION_MUTATION; delete env.D137_FIELD_INVENTORY_MUTATION;
  if (mutation) env.D137_COMPLETION_MUTATION = mutation;
  const startedAt = new Date().toISOString();
  const result = spawnSync(process.execPath, args, { cwd: root, env, stdio: ['ignore', stdout, stderr], timeout: 60000 });
  fs.closeSync(stdout); fs.closeSync(stderr);
  records.push({ id, command: [process.execPath, ...args], cwd: root, startedAt, endedAt: new Date().toISOString(),
    exitCode: result.status, mutation: mutation ?? null, timedOut: result.error?.code === 'ETIMEDOUT' });
  fs.writeFileSync(commandsPath, JSON.stringify(records, null, 2) + '\n');
  assert.equal(result.status, expectedExit, id);
  return fs.readFileSync(path.join(out, id + '.stdout.log'), 'utf8');
};
const red = run('completion-counterfactual', ['--test', '--test-reporter=tap',
  'scripts/qa/day137/validate-day137-completion-r5.test.mjs'], 1, 'LEGACY_EQUAL_ONLY');
assert(red.includes('LEGACY_EQUAL_ONLY_MATCHING_WRONG_OWNER') && red.includes('regression matching wrong expected and actual'));
const tests = fs.readdirSync(path.join(root, 'scripts/qa/day137')).filter(n => n.endsWith('.test.mjs')).sort()
  .map(n => 'scripts/qa/day137/' + n);
const green = run('completion-green-regression', ['--test', '--test-reporter=tap', '--experimental-test-coverage',
  '--test-coverage-include=**/validate-day137-completion-r5.mjs',
  '--test-coverage-include=**/inventory-day137-fields.mjs',
  '--test-coverage-include=**/aggregate-day137-acceptance-r5.mjs', ...tests], 0);
const count = key => Number(green.match(new RegExp('# ' + key + ' (\\d+)'))?.[1]);
assert(count('pass') > 147 && count('fail') === 0 && count('skipped') === 0);
assert(green.includes('start of coverage report') && green.includes('validate-day137-completion-r5.mjs'));
fs.writeFileSync(path.join(out, 'completion-regression-validation.json'), JSON.stringify({
  verdict: 'PASS_LOCAL_HARNESS_ONLY', counterfactualExit: 1, greenExit: 0, tests: count('pass'), failed: 0, skipped: 0,
  testFiles: tests, mutation: 'LEGACY_EQUAL_ONLY', capturedCoverage: 'completion-green-regression.stdout.log',
  productionChanged: false, runtimeCalls: 0, cloudCalls: 0, records,
}, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ verdict: 'PASS_LOCAL_HARNESS_ONLY', tests: count('pass'), failed: 0, skipped: 0,
  runtimeCalls: 0, cloudCalls: 0 }));
