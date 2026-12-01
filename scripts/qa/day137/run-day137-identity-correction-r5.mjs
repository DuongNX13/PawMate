import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url'; import { spawnSync } from 'node:child_process';
import { sha256 } from './validate-day137-pack.mjs';
const root = path.resolve(import.meta.dirname, '../../..');
const out = path.join(root, 'output-evidence/security/day137/d137-acceptance-local-20261002-r1');
const source = fs.readFileSync(path.join(out, 'first-reviewed-validate-day137-completion-r5.mjs'), 'utf8');
assert.equal(sha256(source), '7f22dff9ebf64a74731553f50d32bde10222fa92a56f6a50bc69d8d1d20d0a6d');
// Only module-resolution transport changes; defect-bearing validator body stays exact.
const transported = source.replaceAll("'./validate-day137-completion.mjs'", JSON.stringify(pathToFileURL(path.join(root, 'scripts/qa/day137/validate-day137-completion.mjs')).href))
  .replaceAll("'./validate-day137-pack.mjs'", JSON.stringify(pathToFileURL(path.join(root, 'scripts/qa/day137/validate-day137-pack.mjs')).href));
const target = path.join(out, 'template-counterfactual-module.mjs');
fs.writeFileSync(target, transported, { flag: 'wx' });
const records = [];
const run = (id, args, expected, mutant) => {
  const stdout = fs.openSync(path.join(out, id + '.stdout.log'), 'wx'), stderr = fs.openSync(path.join(out, id + '.stderr.log'), 'wx');
  const env = { ...process.env }; delete env.D137_COMPLETION_MUTATION; delete env.D137_COUNTERFACTUAL_MODULE; delete env.D137_FIELD_INVENTORY_MUTATION;
  if (mutant) { env.D137_COMPLETION_MUTATION = 'TEMPLATE_ONLY'; env.D137_COUNTERFACTUAL_MODULE = pathToFileURL(target).href; }
  const startedAt = new Date().toISOString();
  const r = spawnSync(process.execPath, args, { cwd: root, env, stdio: ['ignore', stdout, stderr], timeout: 60000 });
  fs.closeSync(stdout); fs.closeSync(stderr);
  records.push({ id, command: [process.execPath, ...args], startedAt, endedAt: new Date().toISOString(), exitCode: r.status,
    correctionCycle: 1, counterfactualOriginalSha256: mutant ? sha256(source) : null, transportSha256: mutant ? sha256(transported) : null });
  fs.writeFileSync(path.join(out, 'identity-correction-commands.json'), JSON.stringify(records, null, 2) + '\n');
  assert.equal(r.status, expected, id); return fs.readFileSync(path.join(out, id + '.stdout.log'), 'utf8');
};
const red = run('identity-counterfactual', ['--test', '--test-reporter=tap', 'scripts/qa/day137/validate-day137-completion-r5.test.mjs'], 1, true);
assert(red.includes('TEMPLATE_ONLY_FOREIGN_RESOURCE') && red.includes('regression same-pattern different-resource'));
const tests = fs.readdirSync(path.join(root, 'scripts/qa/day137')).filter(n => n.endsWith('.test.mjs')).sort().map(n => 'scripts/qa/day137/' + n);
const green = run('identity-final-regression', ['--test', '--test-reporter=tap', '--experimental-test-coverage',
  '--test-coverage-include=**/validate-day137-completion-r5.mjs', '--test-coverage-include=**/inventory-day137-fields.mjs',
  '--test-coverage-include=**/aggregate-day137-acceptance-r5.mjs', ...tests], 0, false);
const count = k => Number(green.match(new RegExp('# ' + k + ' (\\d+)'))?.[1]);
assert.equal(count('pass'), 183); assert.equal(count('fail'), 0); assert.equal(count('skipped'), 0);
const totals = green.match(/# all files\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)/); assert(totals);
const coverage = { lines: Number(totals[1]), branches: Number(totals[2]), functions: Number(totals[3]) }; assert(coverage.lines >= 80);
fs.writeFileSync(path.join(out, 'identity-correction-validation.json'), JSON.stringify({ verdict: 'PASS_LOCAL_HARNESS_ONLY',
  redExit: 1, greenExit: 0, tests: 183, failed: 0, skipped: 0, coverage, runtimeCalls: 0, cloudCalls: 0,
  reviewFinding: 'F3-R5-01', firstFailurePreserved: true, correctionCycles: 1,
  sourceSha256: sha256(fs.readFileSync(path.join(root, 'scripts/qa/day137/validate-day137-completion-r5.mjs'))),
  testsSha256: sha256(fs.readFileSync(path.join(root, 'scripts/qa/day137/validate-day137-completion-r5.test.mjs'))),
}, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ verdict: 'PASS_LOCAL_HARNESS_ONLY', tests: 183, coverage, runtimeCalls: 0, cloudCalls: 0 }));
