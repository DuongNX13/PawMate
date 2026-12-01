import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '../../..');
const out = path.join(root, 'output-evidence/security/day137/d137-provider-readiness-20261006-r25');
assert(!fs.existsSync(out), 'Exclusive new evidence path required'); fs.mkdirSync(out);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const commands = [];
function run(id, args, expectedExit = 0, env = {}) {
  const startedAt = new Date().toISOString();
  const r = spawnSync(process.execPath, args, { cwd: root, env: { ...process.env, ...env }, encoding: 'utf8', timeout: 90000 });
  fs.writeFileSync(path.join(out, id + '.stdout.log'), r.stdout ?? '', { flag: 'wx' });
  fs.writeFileSync(path.join(out, id + '.stderr.log'), r.stderr ?? '', { flag: 'wx' });
  const result = { id, executable: process.execPath, args, startedAt, endedAt: new Date().toISOString(),
    exit: r.status, expectedExit, signal: r.signal, error: r.error?.message ?? null };
  commands.push(result); fs.writeFileSync(path.join(out, id + '.command.json'), JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
  assert.equal(r.error, undefined); assert.equal(r.status, expectedExit, id);
  return r.stdout;
}
const budgetFile = path.join(root, 'scripts/qa/day137/day137-provider-budget-r25.mjs');
const budgetBefore = hash(fs.readFileSync(budgetFile));
const source = fs.readFileSync(budgetFile, 'utf8');
const line = "  assert(cleanup || s.phase === 'ordinary', 'CLEANUP_IS_TERMINAL');";
assert(source.includes(line));
const mutant = source.replace(line, '  // Controlled counterfactual: removed terminal cleanup guard.')
  .replace("'./day137-final-provider-oracle-r24c.mjs'", JSON.stringify(pathToFileURL(path.join(root, 'scripts/qa/day137/day137-final-provider-oracle-r24c.mjs')).href));
const mutantFile = path.join(out, 'terminal-guard-mutation.mjs');
fs.writeFileSync(mutantFile, mutant, { flag: 'wx' });
const red = run('red-terminal', ['--test', 'scripts/qa/day137/day137-budget-terminal-regression-r25.test.mjs'], 1, { DAY137_BUDGET_MUTATION: mutantFile });
assert(/AssertionError|Missing expected exception/.test(red), 'RED_MUST_BE_TARGET_ASSERTION');
const green = run('green', ['--test', 'scripts/qa/day137/day137-provider-readiness-r25.test.mjs',
  'scripts/qa/day137/day137-budget-terminal-regression-r25.test.mjs',
  'scripts/qa/day137/day137-provider-timestamp-integration-r24c.test.mjs',
  'scripts/qa/day137/day137-sql-timestamp-r24c.test.mjs']);
assert(/fail 0/.test(green) && /skipped 0/.test(green));
const passed = Number(green.match(/pass (\d+)/)?.[1]); assert(passed >= 65);
run('typecheck', ['backend/node_modules/typescript/bin/tsc', '--noEmit', '--skipLibCheck', '--target', 'ES2022',
  '--module', 'commonjs', '--moduleResolution', 'node', '--esModuleInterop', 'true', 'backend/scripts/day137-final-provider-proof-r25.ts']);
assert.equal(hash(fs.readFileSync(budgetFile)), budgetBefore, 'LIVE_SOURCE_MUTATED');
fs.writeFileSync(path.join(out, 'validation.json'), JSON.stringify({ verdict: 'PASS_LOCAL_READINESS_ONLY',
  tests: { passed, failed: 0, skipped: 0 }, counterfactual: { exit: 1, intendedFailure: true }, commands,
  cloudCalls: 0, servicesStarted: 0, providerRetested: false, fullDay137Acceptance: false }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ passed, redExit: 1, greenExit: 0, typecheckExit: 0, fullDay137Acceptance: false }));
