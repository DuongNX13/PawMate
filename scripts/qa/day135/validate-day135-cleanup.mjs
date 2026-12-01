import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const validateDay135Cleanup = ({ root, runId }) => {
  const evidenceRoot = path.join(root, 'output-evidence/security/day135', runId);
  const cleanup = JSON.parse(
    fs.readFileSync(path.join(evidenceRoot, 'cleanup-validation.json'), 'utf8'),
  );
  const sha256 = (value) =>
    crypto.createHash('sha256').update(value).digest('hex');
  const checks = [
    { id: 'cleanup_pass', pass: cleanup.verdict === 'PASS' },
    { id: 'no_cloud_mutation', pass: cleanup.cloudMutations === 0 },
    { id: 'no_runtime_process', pass: cleanup.runtimeProcessesStarted === 0 },
    { id: 'no_fixture_cleanup_needed', pass: cleanup.fixtureRowsOrObjectsCreated === 0 },
    {
      id: 'historical_gates_stable',
      pass:
        cleanup.historicalGates?.length === 3 &&
        cleanup.historicalGates.every((gate) => {
          const filePath = path.join(root, gate.path);
          if (!fs.existsSync(filePath)) return false;
          const value = fs.readFileSync(filePath);
          return (
            value.length === gate.bytes &&
            sha256(value) === gate.sha256 &&
            gate.sha256 === gate.expectedSha256 &&
            gate.stable === true
          );
        }),
    },
    { id: 'secret_scan_pass', pass: cleanup.evidenceSecretScan === 'PASS' },
  ];
  const verdict = checks.every((entry) => entry.pass) ? 'PASS' : 'FAIL';
  return { schemaVersion: 1, runId, verdict, checks };
};

if (process.argv[1]) {
  if (pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
    const root = path.resolve(import.meta.dirname, '..', '..', '..');
    const runId = process.argv[2] ?? 'closure-20260928-r2';
    const result = validateDay135Cleanup({ root, runId });
    fs.writeFileSync(
      path.join(root, 'output-evidence/security/day135', runId, 'cleanup-validator-result.json'),
      `${JSON.stringify(result, null, 2)}\n`,
    );
    console.log(JSON.stringify(result));
    process.exitCode = result.verdict === 'PASS' ? 0 : 1;
  }
}
