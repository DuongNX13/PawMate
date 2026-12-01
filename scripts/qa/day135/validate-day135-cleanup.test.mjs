import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { validateDay135Cleanup } from './validate-day135-cleanup.mjs';

const sourceRoot = path.resolve(import.meta.dirname, '..', '..', '..');
const sourceRun = path.join(sourceRoot, 'output-evidence/security/day135/closure-20260928-r2');

const copyFixture = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pawmate-d135-cleanup-'));
  const target = path.join(root, 'output-evidence/security/day135/run');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.cpSync(sourceRun, target, { recursive: true });
  const cleanup = JSON.parse(fs.readFileSync(path.join(target, 'cleanup-validation.json'), 'utf8'));
  for (const gate of cleanup.historicalGates) {
    const source = path.join(sourceRoot, gate.path);
    const destination = path.join(root, gate.path);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(source, destination);
  }
  return { root, target };
};

const positive = copyFixture();
assert.equal(validateDay135Cleanup({ root: positive.root, runId: 'run' }).verdict, 'PASS');
fs.rmSync(positive.root, { recursive: true, force: true });

for (const [name, mutate] of [
  ['cloud mutation', (value) => { value.cloudMutations = 1; }],
  ['missing secret scan', (value) => { value.evidenceSecretScan = 'NOT_RUN'; }],
  ['gate drift', (value) => { value.historicalGates[0].sha256 = '0'.repeat(64); }],
]) {
  const fixture = copyFixture();
  const file = path.join(fixture.target, 'cleanup-validation.json');
  const value = JSON.parse(fs.readFileSync(file, 'utf8'));
  mutate(value);
  fs.writeFileSync(file, JSON.stringify(value));
  assert.equal(
    validateDay135Cleanup({ root: fixture.root, runId: 'run' }).verdict,
    'FAIL',
    name,
  );
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

console.log(JSON.stringify({ verdict: 'PASS', positiveFixtures: 1, negativeFixtures: 3 }));
