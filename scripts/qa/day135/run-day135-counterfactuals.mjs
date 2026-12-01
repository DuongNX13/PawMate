import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const backendRoot = path.join(root, 'backend');
const evidenceRoot = path.resolve(
  process.argv[2] ??
    path.join(root, 'output-evidence/security/day135/closure-20260928-r1'),
);
const counterfactualRoot = path.join(evidenceRoot, 'counterfactuals');

fs.mkdirSync(counterfactualRoot, { recursive: true });

const sha256 = (value) =>
  crypto.createHash('sha256').update(value).digest('hex');

const copyBackend = (name) => {
  const target = fs.mkdtempSync(path.join(os.tmpdir(), `pawmate-d135-${name}-`));
  for (const entry of ['src', 'tests']) {
    fs.cpSync(path.join(backendRoot, entry), path.join(target, entry), {
      recursive: true,
    });
  }
  for (const entry of [
    'jest.config.cjs',
    'package.json',
    'package-lock.json',
    'tsconfig.json',
    'tsconfig.test.json',
  ]) {
    fs.copyFileSync(path.join(backendRoot, entry), path.join(target, entry));
  }
  fs.symlinkSync(
    path.join(backendRoot, 'node_modules'),
    path.join(target, 'node_modules'),
    'junction',
  );
  return target;
};

const runMutant = ({ name, source, mutate, testFile, expectedPattern }) => {
  const tempRoot = copyBackend(name);
  const sourcePath = path.join(tempRoot, source);
  const original = fs.readFileSync(sourcePath, 'utf8');
  const mutated = mutate(original);
  if (mutated === original) throw new Error(`MUTATION_NOT_APPLIED:${name}`);
  fs.writeFileSync(sourcePath, mutated, 'utf8');

  const result = spawnSync(
    process.execPath,
    [
      path.join(backendRoot, 'node_modules/jest/bin/jest.js'),
      '--runInBand',
      '--config',
      path.join(tempRoot, 'jest.config.cjs'),
      '--runTestsByPath',
      testFile,
    ],
    {
      cwd: tempRoot,
      encoding: 'utf8',
      env: { ...process.env, NODE_ENV: 'test' },
      timeout: 120_000,
    },
  );

  const stdout = result.stdout ?? '';
  const stderr = result.stderr ?? '';
  fs.writeFileSync(path.join(counterfactualRoot, `${name}.stdout.log`), stdout);
  fs.writeFileSync(path.join(counterfactualRoot, `${name}.stderr.log`), stderr);
  const combined = `${stdout}\n${stderr}`;
  const verdict =
    result.status !== 0 && expectedPattern.test(combined) ? 'RED_CONFIRMED' : 'FAIL';
  const summary = {
    name,
    verdict,
    exitCode: result.status,
    signal: result.signal,
    source,
    sourceSha256: sha256(original),
    mutantSha256: sha256(mutated),
    testFile,
    expectedFailurePattern: expectedPattern.source,
  };
  fs.writeFileSync(
    path.join(counterfactualRoot, `${name}.json`),
    `${JSON.stringify(summary, null, 2)}\n`,
  );
  fs.rmSync(tempRoot, { recursive: true, force: true });
  if (verdict !== 'RED_CONFIRMED') {
    throw new Error(`COUNTERFACTUAL_NOT_RED:${name}`);
  }
  return summary;
};

const reminder = runMutant({
  name: 'reminder-global-trigger-red',
  source: 'src/routes/notifications.ts',
  mutate: (source) =>
    source
      .replace(
        "reminderService: Pick<ReminderService, 'processDueRemindersForUser'>;",
        "reminderService: Pick<ReminderService, 'processDueReminders'>;",
      )
      .replace(
        /await options\.reminderService\.processDueRemindersForUser\(\s*userId,\s*new Date\(\),\s*\)/,
        'await options.reminderService.processDueReminders(new Date())',
      ),
  testFile: 'tests/reminder.routes.test.ts',
  expectedPattern: /Expected:\s+1[\s\S]*Received:\s+2/,
});

const rescue = runMutant({
  name: 'rescue-flag-bypass-red',
  source: 'src/routes/rescue.ts',
  mutate: (source) =>
    source.replaceAll(
      'if (!options.featureAvailability.rescueBrowse) featureUnavailable();',
      'if (false) featureUnavailable();',
    ),
  testFile: 'tests/rescue.feature-flags.test.ts',
  expectedPattern: /Expected:\s+503[\s\S]*Received:\s+200/,
});

console.log(
  JSON.stringify({ verdict: 'PASS', counterfactuals: [reminder, rescue] }),
);
