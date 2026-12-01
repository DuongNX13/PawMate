import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

export const expectedCaseIds = Array.from(
  { length: 18 },
  (_, index) => `D105-${String(index + 1).padStart(2, '0')}`,
);

const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');

export function validateDay105(manifest, root) {
  const errors = [];
  if (manifest?.schema !== 'pawmate.day105.acceptance-manifest.v1') {
    errors.push('schema mismatch');
  }
  if (manifest?.decision !== 'PASS') errors.push('manifest decision is not PASS');
  const cases = Array.isArray(manifest?.cases) ? manifest.cases : [];
  const ids = cases.map((item) => item.id);
  if (cases.length !== 18) errors.push(`expected 18 cases, found ${cases.length}`);
  if (new Set(ids).size !== ids.length) errors.push('duplicate case id');
  for (const id of expectedCaseIds) {
    const item = cases.find((candidate) => candidate.id === id);
    if (!item) {
      errors.push(`missing case ${id}`);
      continue;
    }
    if (item.verdict !== 'PASS') errors.push(`${id} verdict is not PASS`);
    if (!Array.isArray(item.evidence) || item.evidence.length === 0) {
      errors.push(`${id} has no evidence`);
    }
  }
  for (const id of ids) {
    if (!expectedCaseIds.includes(id)) errors.push(`unexpected case ${id}`);
  }
  if (manifest?.counts?.total !== 18 || manifest?.counts?.passed !== 18) {
    errors.push('case counts are not 18/18');
  }
  if (manifest?.production_source_delta !== 0) errors.push('production source delta is not zero');
  if (manifest?.device?.api !== '35') errors.push('device API is not 35');
  if (manifest?.device?.crash_scan !== 'PASS') errors.push('device crash scan is not PASS');
  if (manifest?.cleanup?.status !== 'PASS') errors.push('cleanup is not PASS');
  if (manifest?.data_scan?.status !== 'PASS') errors.push('data scan is not PASS');

  const artifacts = Array.isArray(manifest?.artifacts) ? manifest.artifacts : [];
  const artifactByPath = new Map(artifacts.map((item) => [item.path, item]));
  for (const item of cases) {
    for (const relative of item.evidence ?? []) {
      if (!artifactByPath.has(relative)) errors.push(`${item.id} evidence missing from artifacts: ${relative}`);
    }
  }
  for (const artifact of artifacts) {
    const absolute = path.join(root, ...artifact.path.split('/'));
    if (!fs.existsSync(absolute)) {
      errors.push(`artifact missing: ${artifact.path}`);
      continue;
    }
    const buffer = fs.readFileSync(absolute);
    if (buffer.length !== artifact.bytes) errors.push(`artifact byte mismatch: ${artifact.path}`);
    if (sha256(buffer) !== artifact.sha256) errors.push(`artifact hash mismatch: ${artifact.path}`);
  }
  return { verdict: errors.length === 0 ? 'PASS' : 'FAIL', errors };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const root = path.resolve(import.meta.dirname, '..', '..', '..');
  const manifestPath = path.resolve(process.argv[2] ?? '');
  if (!manifestPath.startsWith(root + path.sep)) throw new Error('Manifest must be inside the PawMate repository.');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const result = {
    schema: 'pawmate.day105.acceptance-validation.v1',
    run_id: manifest.run_id,
    generated_at: new Date().toISOString(),
    ...validateDay105(manifest, root),
  };
  const output = path.join(path.dirname(manifestPath), 'acceptance-validation.json');
  fs.writeFileSync(output, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.verdict === 'PASS' ? 0 : 1;
}
