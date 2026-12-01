import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '../../..');
const runId = process.argv[2];
if (!/^d137-regression-[a-z0-9-]{6,40}$/.test(runId ?? '')) throw new Error('RUN_ID');
const out = path.join(root, 'output-evidence/security/day137', runId);
if (fs.existsSync(out)) throw new Error('IMMUTABLE_RUN');
const storage = path.join(root, 'backend/storage');
if (fs.existsSync(storage) && fs.readdirSync(storage).length) throw new Error('REFUSE_TESTS_WITH_EXISTING_STORAGE');
fs.mkdirSync(out, { recursive: true });
const env = { ...process.env, NODE_ENV: 'test', PAWMATE_DAY70_DB_INTEGRATION: '0', PAWMATE_RESCUE_DB_INTEGRATION: '0' };
const jobs = [
  ['build', 'node_modules/typescript/bin/tsc', ['-p', 'tsconfig.json']],
  ['lint', 'node_modules/eslint/bin/eslint.js', ['src/**/*.ts', 'tests/**/*.ts']],
  ['tests', 'node_modules/jest/bin/jest.js', ['--runInBand', '--config', 'jest.config.cjs', '--json', '--outputFile', path.join(out, 'jest.json'), '--coverage', '--coverageDirectory', path.join(out, 'coverage'), '--coverageReporters=json-summary']],
];
const records = [];
for (const [id, cli, args] of jobs) {
  const stdout = fs.openSync(path.join(out, `${id}.stdout.log`), 'wx');
  const stderr = fs.openSync(path.join(out, `${id}.stderr.log`), 'wx');
  const startedAt = new Date().toISOString();
  const r = spawnSync(process.execPath, [cli, ...args], { cwd: path.join(root, 'backend'), env, stdio: ['ignore', stdout, stderr], timeout: 600000 });
  fs.closeSync(stdout); fs.closeSync(stderr);
  records.push({ id, command: [process.execPath, cli, ...args], cwd: 'backend', startedAt, endedAt: new Date().toISOString(), exitCode: r.status, error: r.error?.message });
  fs.writeFileSync(path.join(out, 'regression.json'), JSON.stringify({ runId, records }, null, 2));
  console.log(JSON.stringify(records.at(-1)));
  if (r.status !== 0) { process.exitCode = 1; break; }
}
