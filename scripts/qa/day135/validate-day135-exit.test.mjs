import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { validateDay135Exit } from './validate-day135-exit.mjs';

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const sourceGate = path.join(
  root,
  'docs/management/gates/D135-SECURITY-EXIT-20260928.json',
);

assert.equal(validateDay135Exit({ root, gatePath: sourceGate }).verdict, 'PASS');

const mutations = [
  ['required skip', (gate) => { gate.execution.required_day135_skipped = 1; }],
  ['stale closure hash', (gate) => { gate.closure.acceptance_validation.sha256 = '0'.repeat(64); }],
  ['premature next day', (gate) => { gate.next = 'Day 136 IN_PROGRESS'; }],
];

for (const [name, mutate] of mutations) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'pawmate-d135-exit-'));
  const gatePath = path.join(directory, 'gate.json');
  const gate = JSON.parse(fs.readFileSync(sourceGate, 'utf8'));
  mutate(gate);
  fs.writeFileSync(gatePath, `${JSON.stringify(gate, null, 2)}\n`);
  assert.equal(
    validateDay135Exit({ root, gatePath }).verdict,
    'FAIL',
    name,
  );
  fs.rmSync(directory, { recursive: true, force: true });
}

console.log(
  JSON.stringify({ verdict: 'PASS', positiveFixtures: 1, negativeFixtures: 3 }),
);
