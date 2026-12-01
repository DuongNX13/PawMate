import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const root = path.resolve(import.meta.dirname, '../../..');
const out = path.join(root, 'output-evidence/security/day137/d137-bootstrap-20261005-r20');
assert(!fs.existsSync(out), 'IMMUTABLE_RUN');
fs.mkdirSync(out, { recursive: true });
const write = (name, value) => fs.writeFileSync(path.join(out, name),
  typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const args = ['node_modules/tsx/dist/cli.mjs', '--test', 'scripts/day137-bootstrap-r20.test.ts'];
const run = (name, mutation) => {
  const env = { ...process.env };
  delete env.DAY137_BOOTSTRAP_COUNTERFACTUAL;
  if (mutation) env.DAY137_BOOTSTRAP_COUNTERFACTUAL = '1';
  const result = spawnSync(process.execPath, args, {
    cwd: path.join(root, 'backend'), env, encoding: 'utf8', timeout: 60000,
  });
  write(name + '.stdout.log', result.stdout ?? '');
  write(name + '.stderr.log', result.stderr ?? '');
  return { command: [process.execPath, ...args], exit: result.status,
    mutation: mutation ? 'restore R18 provider deletion' : null,
    error: result.error?.message ?? null };
};
const red = run('red', true);
assert.equal(red.exit, 1, 'COUNTERFACTUAL_MUST_FAIL');
assert(fs.readFileSync(path.join(out, 'red.stdout.log'), 'utf8')
  .includes('Supabase email-verification configuration is required in production.'));
const green = run('green', false);
assert.equal(green.exit, 0, 'FIX_MUST_PASS');
const sha = p => createHash('sha256').update(fs.readFileSync(path.join(root, p))).digest('hex');
write('validation.json', { schemaVersion: 1, verdict: 'PASS_BOOTSTRAP_REGRESSION', red, green,
  files: ['backend/scripts/day137-bootstrap-r20.ts', 'backend/scripts/day137-bootstrap-r20.test.ts']
    .map(p => ({ path: p, sha256: sha(p), bytes: fs.statSync(path.join(root, p)).size })),
  productionGuardHash: sha('backend/src/config/env.ts'),
  runtimeRequests: 0, cloudRequests: 0, fullDay137Acceptance: false });
console.log(JSON.stringify({ verdict: 'PASS_BOOTSTRAP_REGRESSION', red: red.exit, green: green.exit }));
