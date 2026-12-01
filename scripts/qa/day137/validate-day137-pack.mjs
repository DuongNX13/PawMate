import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
const digest = value => sha256(JSON.stringify(value));
export const matchesRoute = (route, c) => route.method === c.method &&
  new RegExp(`^${route.path.split('/').map(s => s.startsWith(':') ? '[^/]+' : s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('/')}$`).test(c.url.split('?')[0]);

// Pure validator: synthetic unit fixtures do not become product observations.
export function validatePack(input) {
  const { contract, results, routes, db4, cleanup, fixtureCleanup, sourceIntact,
    provenanceIntact, loadOracle, sourceTableNames, supplemental, runnerExit } = input;
  const checks = [];
  const check = (id, pass) => checks.push({ id, pass: Boolean(pass) });
  check('source_intact', sourceIntact);
  check('harness_identity', provenanceIntact);
  check('case_run_identity', results.cases.length > 0 && results.cases.every(c => c.runId === results.runId));
  check('case_source_identity', results.sourceFingerprint === contract.sourceFingerprint && results.cases.every(c => c.sourceFingerprint === contract.sourceFingerprint));
  check('unique_case_ids', new Set(results.cases.map(c => c.id)).size === results.cases.length);
  check('bounded_requests', results.requestCount > 0 && results.requestCount <= contract.localEnvelope.maxApiRequests);
  check('all_executed_cases_pass', results.cases.every(c => c.verdict === 'PASS'));
  check('final_runner_exit_zero', runnerExit === 0);
  check('db4_real_no_skip', db4.success && db4.numPassedTestSuites === 4 && db4.numPassedTests === 10 && db4.numPendingTests === 0 && db4.numFailedTests === 0);
  for (const c of results.cases) {
    const prefix = `case:${c.id}`;
    check(`${prefix}:time_and_basis`, c.basis && c.reviewer && c.precondition?.fixtureUsers && Date.parse(c.endedAt) >= Date.parse(c.startedAt));
    const expected = Array.isArray(c.expected) ? [...c.expected].sort() : c.expected;
    const actual = Array.isArray(c.expected) ? [...(c.actual?.statuses ?? [])].sort() : c.actual?.status;
    check(`${prefix}:status`, JSON.stringify(actual) === JSON.stringify(expected));
    let oracle;
    try { oracle = loadOracle(c.sqlOracle); } catch { /* Missing oracle fails closed. */ }
    check(`${prefix}:sql_identity`, oracle?.runId === results.runId && oracle?.id === c.id);
    check(`${prefix}:fresh_sql`, oracle && digest(oracle.before) === c.precondition?.beforeSqlHash);
    for (const phase of ['before', 'after']) {
      const state = oracle?.[phase];
      check(`${prefix}:sql_${phase}`, state && Object.keys(state).sort().join() === [...sourceTableNames].sort().join() && Object.values(state).every(t => Number.isSafeInteger(t.count) && t.count >= 0 && /^[a-f0-9]{32}$/.test(t.contentHash)));
    }
    if (!Array.isArray(c.expected) && c.expected >= 400) check(`${prefix}:rejected_no_db_effect`, oracle && digest(oracle.before) === digest(oracle.after));
  }
  const coverage = routes.flatMap(route => contract.roles.map(role => {
    const observations = results.cases.filter(c => c.role === role && matchesRoute(route, c));
    return { method: route.method, path: route.path, role,
      observedCaseIds: observations.map(c => c.id),
      states: [...new Set(observations.map(c => c.id.startsWith('D137-FLAG-') ? 'runtime_flag_off' : c.expected >= 400 ? 'rejected' : 'target_enabled'))],
      verdict: observations.some(c => c.verdict === 'PASS' && !c.id.startsWith('D137-FLAG-')) ? 'OBSERVED' : 'MISSING_TARGET_PROOF' };
  }));
  const missing = coverage.filter(r => r.verdict !== 'OBSERVED');
  const executionPass = checks.every(c => c.pass);
  const cleanupChecks = ['processOwned', 'postgresStopped', 'portReleased', 'dataRemoved', 'redisStopped', 'redisPortReleased'].map(id => ({ id, pass: cleanup[id] === true }));
  cleanupChecks.push({ id: 'fixture_run_identity', pass: fixtureCleanup.runId === results.runId });
  cleanupChecks.push({ id: 'fixture_readback_empty', pass: fixtureCleanup.remainingRows === 0 && fixtureCleanup.redisRemaining === 0 && Object.values(fixtureCleanup.sqlAfter ?? {}).every(t => t.count === 0) });
  const fullProof = executionPass && missing.length === 0 && supplemental?.privateObjectProof === true && supplemental?.quotaProof === true && supplemental?.resourceStateContractReviewed === true;
  return {
    execution: { verdict: executionPass ? 'PASS' : 'FAIL', checks },
    cleanup: { verdict: cleanupChecks.every(c => c.pass) ? 'PASS' : 'FAIL', checks: cleanupChecks },
    acceptance: { verdict: fullProof && cleanupChecks.every(c => c.pass) ? 'PASS' : executionPass ? 'PARTIAL' : 'FAIL',
      requiredRoleRows: coverage.length, observedTargetRows: coverage.length - missing.length, missingTargetRows: missing.length,
      missingSupplemental: ['privateObjectProof', 'quotaProof', 'resourceStateContractReviewed'].filter(k => supplemental?.[k] !== true),
      note: 'Observed route/role rows are lower-bound execution coverage, not exhaustive resource-state acceptance.' },
    coverage,
  };
}

export function loadAndValidate(root, runId, supplemental = {}) {
  if (!/^d137-local-[a-z0-9-]{6,40}$/.test(runId)) throw new Error('RUN_ID');
  const folder = path.join(root, 'output-evidence/security/day137', runId);
  const read = name => JSON.parse(fs.readFileSync(path.join(folder, name), 'utf8'));
  const entry = path.join(root, 'output-evidence/security/day137/d137-entry-20261001-r1');
  const contract = JSON.parse(fs.readFileSync(path.join(entry, 'contract.json'), 'utf8'));
  const source = JSON.parse(fs.readFileSync(path.join(entry, 'source-manifest.json'), 'utf8'));
  const matrix = JSON.parse(fs.readFileSync(path.join(entry, 'route-role-matrix.json'), 'utf8'));
  const routes = matrix.rows.filter(r => r.role === 'anonymous').map(({ method, path }) => ({ method, path }));
  const runtime = read('runtime-routes.json');
  if (runtime.runId !== runId || JSON.stringify(runtime.routes.map(r => `${r.method} ${r.path}`).sort()) !== JSON.stringify(routes.map(r => `${r.method} ${r.path}`).sort())) throw new Error('RUNTIME_ROUTE_DRIFT');
  const sourceIntact = source.files.every(f => {
    try { const b = fs.readFileSync(path.join(root, f.path)); return b.length === f.bytes && sha256(b) === f.sha256; } catch { return false; }
  }) && sha256(fs.readFileSync(path.join(root, contract.dependency.path))) === contract.dependency.sha256;
  const provenance = read('harness-provenance.json');
  const provenanceIntact = provenance.runId === runId && provenance.files.every(f => {
    // Historical harness backups remain valid when later test-only coverage is
    // added, while protected source identity is always checked live above.
    const backup = f.path.endsWith('day137-cross-role-proof.ts') ? 'harness-source.ts' : f.path.endsWith('Invoke-Day137LocalMatrix.ps1') ? 'runner-source.ps1' : undefined;
    const candidate = backup && fs.existsSync(path.join(folder, backup)) ? path.join(folder, backup) : path.join(root, f.path);
    const b = fs.readFileSync(candidate); return b.length === f.bytes && sha256(b) === f.sha256;
  });
  let runnerSummary;
  try { runnerSummary = read('db4-summary.json'); } catch { /* Failed runner cannot supply its success summary. */ }
  return validatePack({ contract: { ...contract, roles: matrix.roles }, results: read('cross-role-results.json'), routes,
    db4: read('db4-jest.json'), cleanup: read('cleanup.json'), fixtureCleanup: read('fixture-cleanup.json'),
    sourceIntact, provenanceIntact, supplemental,
    runnerExit: runnerSummary?.runId === runId && runnerSummary?.testExit === 0 ? runnerSummary?.apiExit : undefined,
    sourceTableNames: [...fs.readFileSync(path.join(root, 'backend/prisma/schema.prisma'), 'utf8').matchAll(/@@map\("([a-z_]+)"\)/g)].map(m => m[1]),
    loadOracle: name => {
      if (!/^[A-Za-z0-9_-]+-sql\.json$/.test(name ?? '')) throw new Error('ORACLE_PATH');
      return read(name);
    },
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(import.meta.dirname, '../../..');
  const result = loadAndValidate(root, process.argv[2]);
  console.log(JSON.stringify({ execution: result.execution.verdict, cleanup: result.cleanup.verdict, acceptance: result.acceptance, failedChecks: result.execution.checks.filter(c => !c.pass) }, null, 2));
  process.exitCode = result.execution.verdict === 'PASS' && result.cleanup.verdict === 'PASS' ? result.acceptance.verdict === 'PASS' ? 0 : 2 : 1;
}
