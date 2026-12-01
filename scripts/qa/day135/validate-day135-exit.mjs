import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const sha256 = (value) =>
  crypto.createHash('sha256').update(value).digest('hex');

const artifactMatches = (root, artifact) => {
  const fullPath = path.join(root, artifact.path);
  if (!fs.existsSync(fullPath)) return false;
  const value = fs.readFileSync(fullPath);
  return value.length === artifact.bytes && sha256(value) === artifact.sha256;
};

export const validateDay135Exit = ({ root, gatePath }) => {
  const resolvedGate = gatePath ?? path.join(
    root,
    'docs/management/gates/D135-SECURITY-EXIT-20260928.json',
  );
  const gate = JSON.parse(fs.readFileSync(resolvedGate, 'utf8'));
  const acceptance = JSON.parse(
    fs.readFileSync(
      path.join(root, gate.closure.acceptance_validation.path),
      'utf8',
    ),
  );
  const cleanup = JSON.parse(
    fs.readFileSync(
      path.join(root, gate.closure.cleanup_provenance_validation.path),
      'utf8',
    ),
  );
  const routeResults = JSON.parse(
    fs.readFileSync(path.join(root, gate.closure.route_matrix_results.path), 'utf8'),
  );
  const sourceManifest = JSON.parse(
    fs.readFileSync(path.join(root, gate.closure.final_source_manifest.path), 'utf8'),
  );
  const checks = [];
  const check = (id, pass) => checks.push({ id, pass: Boolean(pass) });

  check(
    'gate_identity',
    gate.gate_id === 'D135-SECURITY-EXIT-20260928' &&
      gate.day === 135 &&
      gate.decision === 'PASS' &&
      gate.execution_status === 'COMPLETE',
  );
  check(
    'dependency_hashes',
    gate.dependencies?.length === 2 &&
      gate.dependencies.every(
        (item) => item.decision === 'PASS' && artifactMatches(root, item),
      ),
  );
  check(
    'denominator',
    gate.denominator?.canonical_d130_routes === 63 &&
      gate.denominator?.supplemental_routes === 2 &&
      gate.denominator?.routes === 65 &&
      gate.denominator?.prisma_models === 28 &&
      gate.denominator?.duplicate_routes === 0 &&
      gate.denominator?.unowned_routes === 0,
  );
  check(
    'oracle_denominator',
    gate.oracles?.length === 4 &&
      ['D135-V01', 'D135-V02', 'D135-V03', 'D135-V04'].every((id) =>
        gate.oracles.some(
          (oracle) =>
            oracle.id === id && oracle.verdict === 'PASS' && oracle.required_skipped === 0,
        ),
      ),
  );
  check(
    'closure_hashes',
    Object.values(gate.closure).every((artifact) => artifactMatches(root, artifact)),
  );
  check(
    'acceptance_and_cleanup',
    acceptance.verdict === 'PASS' &&
      cleanup.verdict === 'PASS' &&
      acceptance.fullRegression?.requiredDay135Skipped === 0 &&
      cleanup.cloudMutations === 0 &&
      cleanup.runtimeProcessesStarted === 0 &&
      cleanup.fixtureRowsOrObjectsCreated === 0,
  );
  check(
    'route_execution',
    routeResults.routeCount === 65 &&
      routeResults.rows?.length === 65 &&
      new Set(routeResults.rows.map((row) => row.surfaceId)).size === 65 &&
      routeResults.rows.every((row) => row.verdict === 'PASS'),
  );
  check(
    'source_fingerprint',
    gate.execution?.source_fingerprint === sourceManifest.sourceFingerprint &&
      sourceManifest.sourceFingerprint === acceptance.sourceFingerprint &&
      acceptance.sourceFingerprint === routeResults.sourceFingerprint &&
      gate.closure.final_source_manifest.source_fingerprint ===
        sourceManifest.sourceFingerprint,
  );
  check(
    'required_execution',
    gate.execution?.focused_skipped === 0 &&
      gate.execution?.required_day135_skipped === 0 &&
      gate.execution?.production_dependency_vulnerabilities === 0 &&
      gate.execution?.mobile_analyze === 'PASS',
  );
  check(
    'next_day_closed',
    typeof gate.next === 'string' &&
      gate.next.includes('ELIGIBLE_FOR_ENTRY_CHECK_NOT_STARTED') &&
      !gate.next.includes('IN_PROGRESS'),
  );

  return {
    schemaVersion: 1,
    gateId: gate.gate_id,
    verdict: checks.every((entry) => entry.pass) ? 'PASS' : 'FAIL',
    checks,
  };
};

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  const root = path.resolve(import.meta.dirname, '..', '..', '..');
  const gatePath = process.argv[2]
    ? path.resolve(process.argv[2])
    : path.join(root, 'docs/management/gates/D135-SECURITY-EXIT-20260928.json');
  const outputPath = path.join(
    root,
    'output-evidence/security/day135/D135-SECURITY-EXIT-20260928-validation.json',
  );
  const result = validateDay135Exit({ root, gatePath });
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result));
  process.exitCode = result.verdict === 'PASS' ? 0 : 1;
}
