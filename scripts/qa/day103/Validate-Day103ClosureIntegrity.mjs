import { createHash } from 'node:crypto';
import { readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const repo = path.resolve(process.argv[2] ?? process.cwd());
const manifestPath = path.resolve(process.argv[3] ?? '');
const outputPath = path.resolve(process.argv[4] ?? '');
if (!process.argv[3] || !process.argv[4]) {
  throw new Error('Usage: node Validate-Day103ClosureIntegrity.mjs <repo> <manifest> <output>');
}

const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
const requiredKinds = new Set([
  'acceptance_manifest', 'combined_validation', 'cleanup_validation',
  'closure_evidence', 'crash_scan', 'privacy_scan', 'production_smoke',
  'build_identity', 'report', 'gate', 'ledger_snapshot', 'knowledge_checkpoint',
  'closure_finalizer',
]);
const seenKinds = new Set();
const checks = [];
for (const item of manifest.artifacts ?? []) {
  seenKinds.add(item.kind);
  const file = path.resolve(repo, item.path.replaceAll('/', path.sep));
  let actualBytes = null;
  let actualSha256 = null;
  let error = null;
  try {
    actualBytes = (await stat(file)).size;
    actualSha256 = createHash('sha256').update(await readFile(file)).digest('hex');
  } catch (caught) {
    error = String(caught?.message ?? caught);
  }
  checks.push({
    kind: item.kind,
    path: item.path,
    expected_bytes: item.bytes,
    actual_bytes: actualBytes,
    expected_sha256: item.sha256,
    actual_sha256: actualSha256,
    pass: !error && actualBytes === item.bytes && actualSha256 === item.sha256,
    error,
  });
}
const missingKinds = [...requiredKinds].filter((kind) => !seenKinds.has(kind));
const duplicateKinds = [...seenKinds].filter(
  (kind) => manifest.artifacts.filter((item) => item.kind === kind).length !== 1,
);
const errors = [
  ...missingKinds.map((kind) => `missing kind: ${kind}`),
  ...duplicateKinds.map((kind) => `duplicate kind: ${kind}`),
  ...checks.filter((item) => !item.pass).map((item) => `integrity mismatch: ${item.path}`),
];
const result = {
  schema: 'pawmate.day103.closure-integrity-validation.v1',
  run_id: manifest.run_id,
  validated_at: new Date().toISOString(),
  manifest: path.relative(repo, manifestPath).replaceAll('\\', '/'),
  required_kind_count: requiredKinds.size,
  artifact_count: checks.length,
  missing_kinds: missingKinds,
  duplicate_kinds: duplicateKinds,
  checks,
  errors,
  status: errors.length === 0 ? 'PASS' : 'FAIL',
};
await writeFile(outputPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ status: result.status, artifacts: checks.length, errors }, null, 2));
if (result.status !== 'PASS') process.exitCode = 1;
