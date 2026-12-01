// No API, cloud, provider or database commands are issued by this runner.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { hash } from './build-day137-state-contract.mjs';

const root = path.resolve(import.meta.dirname, '../../..');
const runId = process.argv[2];
assert(/^d137-preflight-checks-[a-z0-9-]{6,40}$/.test(runId ?? ''), 'RUN_ID');
const out = path.join(root, 'output-evidence/security/day137', runId);
assert(!fs.existsSync(out), 'IMMUTABLE_RUN');
fs.mkdirSync(out, { recursive: true });
const records = [];
const write = (name, data) => fs.writeFileSync(path.join(out, name), JSON.stringify(data, null, 2) + '\n');
const run = (id, args, cwd = root) => {
  const stdout = fs.openSync(path.join(out, `${id}.stdout.log`), 'wx');
  const stderr = fs.openSync(path.join(out, `${id}.stderr.log`), 'wx');
  const startedAt = new Date().toISOString();
  const result = spawnSync(process.execPath, args, { cwd, timeout: 180000, stdio: ['ignore', stdout, stderr] });
  fs.closeSync(stdout); fs.closeSync(stderr);
  records.push({ id, command: [process.execPath, ...args], cwd, startedAt, endedAt: new Date().toISOString(), exitCode: result.status, error: result.error?.message });
  write('commands.json', records);
  return result.status;
};
const exits = [run('local-tests', ['--test', '--test-reporter=tap',
  'backend/scripts/day137-session-oracle.test.mjs',
  'scripts/qa/day137/build-day137-state-contract.test.mjs',
  'scripts/qa/day137/validate-day137-pack.test.mjs',
  'scripts/qa/day137/validate-day137-completion.test.mjs'])];
exits.push(run('current-harness-typecheck', ['node_modules/typescript/bin/tsc', '--noEmit', '--target', 'ES2022', '--module', 'commonjs', '--esModuleInterop', '--skipLibCheck', 'scripts/day137-cross-role-proof.ts'], path.join(root, 'backend')));

// Restore the old r9 zcard==0 oracle in an isolated copy. Positive tombstone
// tests must turn red from a semantic assertion, not from a loader error.
const mutation = path.join(out, 'session-counterfactual');
fs.mkdirSync(mutation);
const oracleSource = fs.readFileSync(path.join(root, 'backend/scripts/day137-session-oracle.mjs'), 'utf8');
assert(oracleSource.includes("assert(Number.isSafeInteger(indexedCount) && indexedCount > 0, 'REVOCATION_NOT_OBSERVED');"));
fs.writeFileSync(path.join(mutation, 'day137-session-oracle.mjs'), oracleSource.replace(
  "assert(Number.isSafeInteger(indexedCount) && indexedCount > 0, 'REVOCATION_NOT_OBSERVED');",
  "assert.equal(indexedCount, 0, 'OLD_INDEX_MUST_BE_EMPTY');"));
fs.copyFileSync(path.join(root, 'backend/scripts/day137-session-oracle.test.mjs'), path.join(mutation, 'day137-session-oracle.test.mjs'));
const red = run('session-counterfactual-RED', ['--test', '--test-reporter=tap', path.join(mutation, 'day137-session-oracle.test.mjs')]);
const redLog = fs.readFileSync(path.join(out, 'session-counterfactual-RED.stdout.log'), 'utf8');
assert.equal(red, 1);
assert(redLog.includes('OLD_INDEX_MUST_BE_EMPTY'));
const green = run('session-final-GREEN', ['--test', '--test-reporter=tap', 'backend/scripts/day137-session-oracle.test.mjs']);
assert.equal(green, 0);

const blindspot = path.join(out, 'supplement-counterfactual');
fs.mkdirSync(blindspot);
const completionSource = fs.readFileSync(path.join(root, 'scripts/qa/day137/validate-day137-completion.mjs'), 'utf8');
const needle = 'const check = (id, pass) => checks.push({ id, pass: Boolean(pass) });';
assert(completionSource.includes(needle));
fs.writeFileSync(path.join(blindspot, 'validate-day137-completion.mjs'), completionSource.replace(needle,
  "const check = (id, pass) => checks.push({ id, pass: Boolean(pass) || ((id.startsWith('storage:') || id === 'privateObjectProof:identity') && supplemental?.privateObjectProof === true) || ((id.startsWith('quota:') || id === 'quotaProof:identity') && supplemental?.quotaProof === true) });"));
for (const name of ['validate-day137-completion.test.mjs', 'validate-day137-pack.mjs']) fs.copyFileSync(path.join(root, 'scripts/qa/day137', name), path.join(blindspot, name));
const booleanRed = run('supplement-counterfactual-RED', ['--test', '--test-reporter=tap', path.join(blindspot, 'validate-day137-completion.test.mjs')]);
const booleanRedLog = fs.readFileSync(path.join(out, 'supplement-counterfactual-RED.stdout.log'), 'utf8');
assert.equal(booleanRed, 1);
assert(booleanRedLog.includes('rejects boolean_storage') && booleanRedLog.includes("'PASS'"));
const booleanGreen = run('supplement-final-GREEN', ['--test', '--test-reporter=tap', 'scripts/qa/day137/validate-day137-completion.test.mjs']);
assert.equal(booleanGreen, 0);
const proof = { runId, verdict: exits.every(e => e === 0) ? 'PASS_HARNESS_ONLY' : 'FAIL',
  primaryExits: exits, counterfactual: { session: { red, green }, booleanSupplement: { red: booleanRed, green: booleanGreen } },
  runtimeRequests: 0, cloudRequests: 0, runtimeApproval: 'PENDING_NEW_ENVELOPE', day137Acceptance: 'PARTIAL_NOT_PASS' };
write('preflight-validation.json', proof);
const files = fs.readdirSync(out).filter(name => !fs.statSync(path.join(out, name)).isDirectory()).map(name => {
  const bytes = fs.readFileSync(path.join(out, name));
  return { path: path.relative(root, path.join(out, name)).replaceAll('\\', '/'), bytes: bytes.length, sha256: hash(bytes) };
});
write('manifest.json', { runId, frozenAt: new Date().toISOString(), files });
console.log(JSON.stringify(proof));
if (exits.some(e => e !== 0)) process.exitCode = 1;
