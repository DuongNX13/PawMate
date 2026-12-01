import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const root = path.resolve(import.meta.dirname, '../../..');
const relative = 'output-evidence/security/day137/d137-catalog-regression-20261005-r21';
const out = path.join(root, relative);
assert(!fs.existsSync(out), 'IMMUTABLE_RUN');
fs.mkdirSync(out, { recursive: true });
const files = ['scripts/qa/day137/consolidate-day137-acceptance-r21.mjs',
  'scripts/qa/day137/consolidate-day137-acceptance-r21.test.mjs',
  'scripts/qa/day137/day137-pending-state-recipes-r21.mjs',
  'scripts/qa/day137/day137-pending-state-recipes-r21.test.mjs'];
const reference = relativePath => {
  const bytes = fs.readFileSync(path.join(root, relativePath));
  return { path: relativePath, bytes: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex') };
};
const records = [];
function run(id, targets, override, expectedExit) {
  const startedAt = new Date().toISOString();
  const args = ['--test', '--test-reporter=tap', ...targets];
  const result = spawnSync(process.execPath, args, { cwd: root,
    env: { ...process.env, DAY137_CATALOG_COUNTERFACTUAL: '0',
      DAY137_RECIPE_COUNTERFACTUAL: '', ...override }, encoding: 'utf8', timeout: 60000 });
  for (const stream of ['stdout', 'stderr']) {
    fs.writeFileSync(path.join(out, `${id}.${stream}.log`), result[stream] ?? '', { flag: 'wx' });
  }
  const record = { id, command: [process.execPath, ...args], override,
    startedAt, endedAt: new Date().toISOString(), exitCode: result.status,
    signal: result.signal, passed: Number(result.stdout?.match(/# pass (\d+)/)?.[1]),
    failed: Number(result.stdout?.match(/# fail (\d+)/)?.[1]),
    skipped: Number(result.stdout?.match(/# skipped (\d+)/)?.[1]) };
  records.push(record);
  fs.writeFileSync(path.join(out, 'commands.json'), JSON.stringify(records, null, 2) + '\n');
  assert.equal(result.status, expectedExit, id + ':EXIT');
  assert.equal(record.skipped, 0, id + ':NO_SKIP');
  if (expectedExit === 1) assert(record.failed > 0, id + ':MUTATION_NOT_RED');
  else assert(record.passed > 0 && record.failed === 0, id + ':GREEN_REQUIRED');
  return record;
}
const catalogRed = run('catalog-red', [files[1]], { DAY137_CATALOG_COUNTERFACTUAL: '1' }, 1);
assert.equal(catalogRed.failed, 8, 'OLD_VALIDATOR_MUST_ACCEPT_ALL_EIGHT_INVALID_BINDINGS');
const recipeRed = run('recipe-red', [files[3]], { DAY137_RECIPE_COUNTERFACTUAL: 'staging-verified' }, 1);
assert.equal(recipeRed.failed, 1, 'STAGING_MUTATION_MUST_FAIL_NATIVE_PREDICATE');
const green = run('green', [files[1], files[3]], {}, 0);
assert.equal(green.passed, 16);
const sourceReferences = files.map(reference);
const logs = fs.readdirSync(out).map(file => reference(`${relative}/${file}`));
const result = { verdict: 'PASS_CATALOG_RED_GREEN_NOT_PRODUCT_ACCEPTANCE',
  redCatalogExit: 1, redInvalidBindings: 8, redNativeStateExit: 1,
  greenExit: 0, greenTests: 16, skipped: 0, records, sourceReferences, logs,
  fullDay137Acceptance: false };
fs.writeFileSync(path.join(out, 'validation.json'), JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
for (const original of [...sourceReferences, ...logs]) assert.deepEqual(reference(original.path), original);
console.log(JSON.stringify({ verdict: result.verdict, red: [1, 1], green: 0,
  tests: green.passed, skipped: 0 }));
