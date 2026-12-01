import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { validateDay135Evidence } from './validate-day135-evidence.mjs';

const sourceRoot = path.resolve(import.meta.dirname, '..', '..', '..');
const sourceRun = path.join(
  sourceRoot,
  'output-evidence/security/day135/closure-20260928-r2',
);

const copyFixture = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pawmate-d135-validator-'));
  const target = path.join(root, 'output-evidence/security/day135/run');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.cpSync(sourceRun, target, { recursive: true });
  const manifest = JSON.parse(fs.readFileSync(path.join(target, 'evidence-manifest.json'), 'utf8'));
  manifest.artifacts = manifest.artifacts.map((artifact) => ({
    ...artifact,
    path: artifact.path.replace(
      'output-evidence/security/day135/closure-20260928-r2/',
      'output-evidence/security/day135/run/',
    ),
  }));
  fs.writeFileSync(
    path.join(target, 'evidence-manifest.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  for (const artifact of manifest.artifacts) {
    const source = path.join(sourceRoot, artifact.path);
    const destination = path.join(root, artifact.path);
    if (!fs.existsSync(destination)) {
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.copyFileSync(source, destination);
    }
  }
  return { root, target };
};

const positive = copyFixture();
const positiveResult = validateDay135Evidence({ root: positive.root, runId: 'run' });
if (positiveResult.verdict !== 'PASS') console.error(JSON.stringify(positiveResult));
assert.equal(positiveResult.verdict, 'PASS');
fs.rmSync(positive.root, { recursive: true, force: true });

const mutations = [
  ['missing route', (target) => {
    const file = path.join(target, 'route-matrix-results.json');
    const value = JSON.parse(fs.readFileSync(file, 'utf8'));
    value.rows.pop();
    fs.writeFileSync(file, JSON.stringify(value));
  }],
  ['required skip', (target) => {
    const file = path.join(target, 'acceptance-validation.json');
    const value = JSON.parse(fs.readFileSync(file, 'utf8'));
    value.fullRegression.requiredDay135Skipped = 1;
    fs.writeFileSync(file, JSON.stringify(value));
  }],
  ['missing red proof', (target) => {
    const file = path.join(target, 'acceptance-validation.json');
    const value = JSON.parse(fs.readFileSync(file, 'utf8'));
    value.counterfactuals = [];
    fs.writeFileSync(file, JSON.stringify(value));
  }],
  ['stale hash', (target) => {
    fs.appendFileSync(path.join(target, 'commands.json'), '\n');
  }],
];
for (const [name, mutate] of mutations) {
  const fixture = copyFixture();
  mutate(fixture.target);
  assert.equal(
    validateDay135Evidence({ root: fixture.root, runId: 'run' }).verdict,
    'FAIL',
    name,
  );
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

console.log(JSON.stringify({ verdict: 'PASS', positiveFixtures: 1, negativeFixtures: mutations.length }));
