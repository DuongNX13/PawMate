import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repository = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const evidenceRoot = process.env.DAY134_EVIDENCE_ROOT;
const stage = process.env.DAY134_SOURCE_CHECK_STAGE ?? 'pre';
if (!['pre', 'post'].includes(stage)) throw new Error('DAY134_SOURCE_CHECK_STAGE_INVALID');
if (!evidenceRoot || !resolve(evidenceRoot).startsWith(resolve(join(repository, 'output-evidence/security/day134')))) {
  throw new Error('DAY134_EVIDENCE_ROOT_INVALID');
}
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const manifestPath = join(repository, 'output-evidence/security/day134/entry-20260928-r1/source-manifest.json');
const gatePath = join(repository, 'docs/management/gates/D134-ENTRY-20260928.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const gate = JSON.parse(readFileSync(gatePath, 'utf8'));
if (gate.decision !== 'PASS' || gate.execution_status !== 'IN_PROGRESS') throw new Error('D134_ENTRY_GATE_NOT_OPEN');
const mismatches = [];
for (const expected of manifest.files) {
  const absolute = join(repository, expected.path);
  if (!existsSync(absolute)) {
    mismatches.push({ path: expected.path, reason: 'missing' });
    continue;
  }
  const content = readFileSync(absolute);
  const actual = { bytes: content.length, sha256: sha256(content) };
  if (actual.bytes !== expected.bytes || actual.sha256 !== expected.sha256) {
    mismatches.push({ path: expected.path, reason: 'drift', expected: { bytes: expected.bytes, sha256: expected.sha256 }, actual });
  }
}
const result = {
  schemaVersion: 1,
  runId: process.env.DAY134_RUN_ID,
  verdict: mismatches.length === 0 ? 'PASS' : 'FAIL',
  manifestFilesChecked: manifest.files.length,
  entryGate: gate.gate_id,
  mismatches,
};
writeFileSync(join(evidenceRoot, `source-revalidation-${stage}.json`), `${JSON.stringify({ ...result, stage }, null, 2)}\n`);
process.stdout.write(`${JSON.stringify(result)}\n`);
if (mismatches.length > 0) process.exitCode = 1;
