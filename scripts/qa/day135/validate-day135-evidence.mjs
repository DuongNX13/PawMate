import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const validateDay135Evidence = ({ root, runId }) => {
  const evidenceRoot = path.join(root, 'output-evidence/security/day135', runId);
  const readJson = (name) =>
    JSON.parse(fs.readFileSync(path.join(evidenceRoot, name), 'utf8'));
  const sha256 = (value) =>
    crypto.createHash('sha256').update(value).digest('hex');
  const checks = [];
  const check = (id, pass) => checks.push({ id, pass: Boolean(pass) });

  const acceptance = readJson('acceptance-validation.json');
  const routes = readJson('route-matrix-results.json');
  const manifest = readJson('evidence-manifest.json');
  check('acceptance_pass', acceptance.verdict === 'PASS');
  check(
    'oracle_denominator',
    ['D135-V01', 'D135-V02', 'D135-V03', 'D135-V04'].every(
      (id) => acceptance.validations?.[id] === 'PASS',
    ),
  );
  check(
    'route_denominator',
    routes.routeCount === 65 &&
      routes.rows?.length === 65 &&
      new Set(routes.rows.map((row) => row.surfaceId)).size === 65 &&
      routes.rows.every(
        (row) => row.verdict === 'PASS' && row.executionEvidence && row.evidence?.length,
      ),
  );
  check('no_required_skip', acceptance.focusedTests?.skipped === 0 && acceptance.fullRegression?.requiredDay135Skipped === 0);
  check('counterfactuals', acceptance.counterfactuals?.length === 2 && acceptance.counterfactuals.every((item) => item.verdict === 'RED_CONFIRMED'));
  check('mobile_compatibility', acceptance.mobileCompatibility?.analyze === 'PASS' && acceptance.mobileCompatibility?.testsPassed === 97);
  check('dependency_audit', acceptance.productionDependencyVulnerabilities === 0);
  check('source_consistency', acceptance.sourceFingerprint === routes.sourceFingerprint && routes.sourceFingerprint === manifest.sourceFingerprint);
  check(
    'manifest_hashes',
    manifest.artifacts?.length > 0 &&
      manifest.artifacts.every((artifact) => {
        const fullPath = path.join(root, artifact.path);
        if (!fs.existsSync(fullPath)) return false;
        const value = fs.readFileSync(fullPath);
        return value.length === artifact.bytes && sha256(value) === artifact.sha256;
      }),
  );
  const verdict = checks.every((entry) => entry.pass) ? 'PASS' : 'FAIL';
  return { schemaVersion: 1, runId, verdict, checks };
};

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  const root = path.resolve(import.meta.dirname, '..', '..', '..');
  const runId = process.argv[2] ?? 'closure-20260928-r2';
  const result = validateDay135Evidence({ root, runId });
  fs.writeFileSync(
    path.join(root, 'output-evidence/security/day135', runId, 'validator-result.json'),
    `${JSON.stringify(result, null, 2)}\n`,
  );
  console.log(JSON.stringify(result));
  process.exitCode = result.verdict === 'PASS' ? 0 : 1;
}
