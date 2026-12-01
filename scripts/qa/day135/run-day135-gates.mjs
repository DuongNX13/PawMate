import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const backendRoot = path.join(root, 'backend');
const npmCli = path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
const runId = process.argv[2] ?? 'closure-20260928-r1';
const evidenceRoot = path.join(
  root,
  'output-evidence/security/day135',
  runId,
);
if (fs.existsSync(path.join(evidenceRoot, 'commands.json'))) {
  throw new Error(`RUN_ALREADY_FINALIZED:${runId}`);
}
fs.mkdirSync(evidenceRoot, { recursive: true });

const sha256File = (filePath) =>
  crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');

const walk = (directory) =>
  fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return walk(fullPath);
    return [fullPath];
  });

const sourceFiles = [
  ...walk(path.join(backendRoot, 'src')),
  ...walk(path.join(backendRoot, 'tests')),
  path.join(backendRoot, 'package.json'),
  path.join(backendRoot, 'package-lock.json'),
  path.join(backendRoot, 'prisma/schema.prisma'),
  path.join(
    root,
    'docs/qa/security/day135/DAY135_ENDPOINT_AUTHORIZATION_MATRIX_20260928.json',
  ),
].sort();
const sourceFingerprint = crypto
  .createHash('sha256')
  .update(
    sourceFiles
      .map((filePath) => `${path.relative(root, filePath)}\0${sha256File(filePath)}`)
      .join('\n'),
  )
  .digest('hex');

const gitHead = spawnSync('git.exe', ['rev-parse', 'HEAD'], {
  cwd: root,
  encoding: 'utf8',
});
const baseline = {
  schemaVersion: 1,
  runId,
  startedAt: new Date().toISOString(),
  gitHead: gitHead.status === 0 ? gitHead.stdout.trim() : null,
  sourceFingerprint,
  sourceFileCount: sourceFiles.length,
};
fs.writeFileSync(
  path.join(evidenceRoot, 'baseline.json'),
  `${JSON.stringify(baseline, null, 2)}\n`,
);

const focusedTests = [
  'tests/adoption-chat.routes.test.ts',
  'tests/adoption-chat.service.test.ts',
  'tests/adoption-backend.feature.test.ts',
  'tests/adoption.routes.test.ts',
  'tests/adoption.service.test.ts',
  'tests/auth.routes.test.ts',
  'tests/auth.service.test.ts',
  'tests/day131.security.test.ts',
  'tests/day133.route-quota.test.ts',
  'tests/health.test.ts',
  'tests/pet.routes.test.ts',
  'tests/pet.service.contract.test.ts',
  'tests/reminder.routes.test.ts',
  'tests/process-due-reminders-job.test.ts',
  'tests/preference.routes.test.ts',
  'tests/preference.service.test.ts',
  'tests/rescue.routes.test.ts',
  'tests/rescue.write.routes.test.ts',
  'tests/rescue.feature-flags.test.ts',
  'tests/rescue.media.service.test.ts',
  'tests/review.routes.test.ts',
  'tests/vet.routes.test.ts',
  'tests/vet.contract.test.ts',
  'tests/day135.authorization-validation.test.ts',
];

const commands = [
  {
    id: 'matrix',
    cwd: root,
    file: process.execPath,
    args: ['scripts/qa/day135/build-day135-route-matrix.mjs'],
  },
  {
    id: 'counterfactuals',
    cwd: root,
    file: process.execPath,
    args: ['scripts/qa/day135/run-day135-counterfactuals.mjs', evidenceRoot],
  },
  {
    id: 'prisma-validate',
    cwd: backendRoot,
    file: process.execPath,
    args: [npmCli, 'run', 'prisma:validate'],
  },
  {
    id: 'lint',
    cwd: backendRoot,
    file: process.execPath,
    args: [npmCli, 'run', 'lint'],
  },
  {
    id: 'build',
    cwd: backendRoot,
    file: process.execPath,
    args: [npmCli, 'run', 'build'],
  },
  {
    id: 'focused-security-tests',
    cwd: backendRoot,
    file: process.execPath,
    args: [npmCli, 'test', '--', '--runTestsByPath', ...focusedTests],
  },
  {
    id: 'full-tests',
    cwd: backendRoot,
    file: process.execPath,
    args: [npmCli, 'test'],
  },
  {
    id: 'coverage',
    cwd: backendRoot,
    file: process.execPath,
    args: [npmCli, 'run', 'test:coverage'],
  },
  {
    id: 'production-dependency-audit',
    cwd: backendRoot,
    file: process.execPath,
    args: [npmCli, 'audit', '--omit=dev', '--json'],
  },
];

const outcomes = [];
for (const command of commands) {
  const startedAt = new Date().toISOString();
  const result = spawnSync(command.file, command.args, {
    cwd: command.cwd,
    encoding: 'utf8',
    env: { ...process.env, NODE_ENV: 'test' },
    timeout: 15 * 60_000,
  });
  const stdout = result.stdout ?? '';
  const stderr = result.stderr ?? '';
  fs.writeFileSync(path.join(evidenceRoot, `${command.id}.stdout.log`), stdout);
  fs.writeFileSync(path.join(evidenceRoot, `${command.id}.stderr.log`), stderr);
  const outcome = {
    id: command.id,
    command: [command.file, ...command.args].join(' '),
    cwd: path.relative(root, command.cwd) || '.',
    startedAt,
    finishedAt: new Date().toISOString(),
    exitCode: result.status,
    signal: result.signal,
    spawnError: result.error?.message ?? null,
    stdoutBytes: Buffer.byteLength(stdout),
    stderrBytes: Buffer.byteLength(stderr),
    verdict: result.status === 0 ? 'PASS' : 'FAIL',
  };
  outcomes.push(outcome);
  fs.writeFileSync(
    path.join(evidenceRoot, 'commands.partial.json'),
    `${JSON.stringify({ runId, sourceFingerprint, outcomes }, null, 2)}\n`,
  );
  if (result.status !== 0) break;
}

const allPassed = outcomes.length === commands.length && outcomes.every(
  (outcome) => outcome.verdict === 'PASS',
);
const result = {
  schemaVersion: 1,
  runId,
  sourceFingerprint,
  requiredCommandCount: commands.length,
  executedCommandCount: outcomes.length,
  verdict: allPassed ? 'PASS' : 'FAIL',
  outcomes,
};
fs.writeFileSync(
  path.join(evidenceRoot, 'commands.json'),
  `${JSON.stringify(result, null, 2)}\n`,
);
console.log(JSON.stringify(result, null, 2));
process.exitCode = allPassed ? 0 : 1;
