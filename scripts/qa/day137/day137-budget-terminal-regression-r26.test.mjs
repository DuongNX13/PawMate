import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
const root = path.resolve(import.meta.dirname, '../../..');
const module = process.env.DAY137_BUDGET_MUTATION ?? path.join(root, 'scripts/qa/day137/day137-provider-budget-r26.mjs');
const { claimRequest } = await import(pathToFileURL(module).href);
test('ordinary requests cannot restart after cleanup while unused capacity remains', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'day137-terminal-regression-'));
  try {
    const c = { contractId: 'd137-final-provider-r26', runId: 'synthetic-r26' }, bytes = JSON.stringify(c);
    const file = path.join(dir, 'contract.json'), at = Date.parse('2026-10-06T10:00:00.000Z');
    fs.writeFileSync(file, bytes);
    fs.writeFileSync(path.join(dir, 'request-budget.json'), JSON.stringify({ envelopeId: c.contractId,
      runId: c.runId, envelopeSha256: createHash('sha256').update(bytes).digest('hex'),
      startedAt: new Date(at).toISOString(), deadlineMs: at + 3600000,
      total: 1, cloud: 1, cleanup: 1, runtime: 0, phase: 'cleanup' }));
    assert.throws(() => claimRequest(file, 'cloud', false, at + 1), /CLEANUP_IS_TERMINAL/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
