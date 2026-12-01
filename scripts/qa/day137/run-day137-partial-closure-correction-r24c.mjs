import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '../../..');
const relative = 'output-evidence/security/day137/d137-partial-closure-review-20261006-r24c';
const mode = process.argv[2];
assert(['red-f2', 'red-f1', 'green'].includes(mode));
const args = ['--test'];
if (mode === 'red-f1') args.push('--test-name-pattern', 'Windows native executable');
args.push('scripts/qa/day137/close-day137-provider-partial-r24c.test.mjs');
if (mode === 'green') args.push('scripts/qa/day137/day137-provider-timestamp-integration-r24c.test.mjs',
  'scripts/qa/day137/day137-sql-timestamp-r24c.test.mjs');
const env = { ...process.env, TZ: 'Asia/Bangkok' };
if (mode === 'red-f1') env.DAY137_OLD_WINDOWS_PROCESS_PREDICATE = '1';
const reference = file => {
  const bytes = fs.readFileSync(path.join(root, file));
  return { path: file, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
};
const startedAt = new Date().toISOString();
const result = spawnSync(process.execPath, args, { cwd: root, env, encoding: 'utf8', timeout: 60000, windowsHide: true });
const write = (name, value) => fs.writeFileSync(path.join(root, relative, name), value, { flag: 'wx' });
write(mode + '.stdout.log', result.stdout ?? '');
write(mode + '.stderr.log', result.stderr ?? '');
write(mode + '.json', JSON.stringify({ mode, startedAt, endedAt: new Date().toISOString(), command: { exe: process.execPath, args },
  exitCode: result.status, signal: result.signal, error: result.error?.message,
  mutation: mode === 'red-f1' ? 'restore old single-sided slash-normalization predicate in test only' : null,
  source: [reference('scripts/qa/day137/close-day137-provider-partial-r24c.mjs'), reference('scripts/qa/day137/close-day137-provider-partial-r24c.test.mjs')],
  stdout: reference(relative + '/' + mode + '.stdout.log'), stderr: reference(relative + '/' + mode + '.stderr.log'),
  cloudCalls: 0, runtimeApiCalls: 0, fullDay137Acceptance: false }, null, 2) + '\n');
assert.equal(result.status, mode === 'green' ? 0 : 1);
console.log(JSON.stringify({ mode, exitCode: result.status, cloudCalls: 0, fullDay137Acceptance: false }));
