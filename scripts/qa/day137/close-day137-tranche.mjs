import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { loadAndValidate, sha256 } from './validate-day137-pack.mjs';

const root = path.resolve(import.meta.dirname, '../../..');
const relative = 'output-evidence/security/day137/d137-tranche-closure-20261001-r1';
const out = path.join(root, relative);
if (fs.existsSync(out)) throw new Error('IMMUTABLE_RUN');
fs.mkdirSync(out, { recursive: true });
const write = (name, obj) => fs.writeFileSync(path.join(out, name), JSON.stringify(obj, null, 2) + '\n');
const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));

// A controlled mutation restores the validator's real pre-fix bug. The same
// negative tests must fail on it and pass on the final implementation.
const validatorSource = fs.readFileSync(path.join(root, 'scripts/qa/day137/validate-day137-pack.mjs'), 'utf8');
const check = "  check('final_runner_exit_zero', runnerExit === 0);\n";
if (!validatorSource.includes(check)) throw new Error('MUTATION_ANCHOR');
fs.writeFileSync(path.join(out, 'pre-fix-validator.mjs'), validatorSource.replace(check, ''));
const tests = fs.readFileSync(path.join(root, 'scripts/qa/day137/validate-day137-pack.test.mjs'), 'utf8');
fs.writeFileSync(path.join(out, 'pre-fix-validator.test.mjs'), tests.replace("'./validate-day137-pack.mjs'", "'./pre-fix-validator.mjs'"));
const execute = (id, args) => {
  const stdout = fs.openSync(path.join(out, `${id}.stdout.log`), 'wx');
  const stderr = fs.openSync(path.join(out, `${id}.stderr.log`), 'wx');
  const startedAt = new Date().toISOString();
  const r = spawnSync(process.execPath, args, { cwd: root, stdio: ['ignore', stdout, stderr], timeout: 30000 });
  fs.closeSync(stdout); fs.closeSync(stderr);
  return { id, command: [process.execPath, ...args], startedAt, endedAt: new Date().toISOString(), exitCode: r.status };
};
const red = execute('counterfactual-red', ['--test', path.join(out, 'pre-fix-validator.test.mjs')]);
const green = execute('counterfactual-green', ['--test', 'scripts/qa/day137/validate-day137-pack.test.mjs']);
if (red.exitCode !== 1 || green.exitCode !== 0) throw new Error('RED_GREEN_NOT_PROVEN');
write('validator-counterfactual.json', { verdict: 'PASS', red, green, scope: 'synthetic evidence-validator mutation only; not product runtime acceptance' });

const scan = read('output-evidence/security/day137/d137-final-checks-20261001-r1/secret-pii-scan.json');
const fixturePath = 'backend/tests/day103.location-privacy.test.ts';
const fixtureSource = fs.readFileSync(path.join(root, fixturePath), 'utf8');
const emailPattern = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const known = [...fixtureSource.matchAll(emailPattern)].map(m => m[0]);
if (scan.matches.length !== 1 || scan.matches[0].kind !== 'real_email' || !scan.matches[0].path.endsWith('/jest.json')) throw new Error('UNRESOLVED_SCAN_MATCH');
const jest = read(scan.matches[0].path);
const matchingTitles = jest.testResults.flatMap(s => s.assertionResults).map(a => a.fullName).filter(t => known.some(email => t.includes(email)));
if (!matchingTitles.length || known.length !== 1) throw new Error('PII_SOURCE_NOT_PROVEN');
// The flagged value is a literal synthetic redaction fixture in source, not
// a live-account lookup. Keep original flagged scan; write separate resolution.
write('secret-pii-resolution.json', { verdict: 'PASS_REVIEWED_STATIC_FIXTURE', rawScanPreserved: true,
  rawScan: 'output-evidence/security/day137/d137-final-checks-20261001-r1/secret-pii-scan.json',
  basis: { path: fixturePath, bytes: Buffer.byteLength(fixtureSource), sha256: sha256(fixtureSource), staticFixtureEmailCount: known.length, matchingTestTitles: matchingTitles.length },
  reason: 'Literal email in Day103 contact-redaction unit fixture propagated into Jest test title; no remote user data was read. No JWT/secret-key matches.' });

const packs = {};
for (const runId of ['d137-local-20261001-r7', 'd137-local-20261001-r9']) {
  packs[runId] = loadAndValidate(root, runId);
  write(`${runId}-acceptance-validation.json`, packs[runId]);
}
if (packs['d137-local-20261001-r7'].execution.verdict !== 'PASS' || packs['d137-local-20261001-r9'].execution.verdict !== 'FAIL') throw new Error('HISTORICAL_EXIT_DISPOSITION');
const last = packs['d137-local-20261001-r9'];
write('remaining-route-role-rows.json', { runId: 'd137-local-20261001-r9', requiredRoleRows: 325, observedTargetRows: last.acceptance.observedTargetRows,
  missing: last.coverage.filter(row => row.verdict !== 'OBSERVED'),
  note: 'An OBSERVED row has at least one real case; additional resource-state/field coverage remains required. No missing row is N/A by default.' });
const cleanupFiles = fs.readdirSync(path.join(root, 'output-evidence/security/day137')).filter(n => n.startsWith('d137-local-')).map(runId => {
  const c = read(`output-evidence/security/day137/${runId}/cleanup.json`);
  return { runId, pass: ['processOwned', 'postgresStopped', 'portReleased', 'dataRemoved', 'redisStopped', 'redisPortReleased'].every(k => c[k] === true) };
});
if (cleanupFiles.some(c => !c.pass)) throw new Error('CLEANUP_NOT_PROVEN');
write('all-attempt-cleanup.json', { verdict: 'PASS', attempts: cleanupFiles });

const entry = read('output-evidence/security/day137/d137-entry-20261001-r1/contract.json');
const baseline = read('output-evidence/security/day137/d137-entry-20261001-r1/source-manifest.json');
const drift = baseline.files.filter(f => {
  const b = fs.readFileSync(path.join(root, f.path)); return b.length !== f.bytes || sha256(b) !== f.sha256;
}).map(f => f.path);
if (drift.length || sha256(fs.readFileSync(path.join(root, entry.dependency.path))) !== entry.dependency.sha256) throw new Error('PROTECTED_SOURCE_DRIFT');
write('protected-source-validation.json', { verdict: 'PASS', sourceFingerprint: baseline.sourceFingerprint, verifiedFiles: baseline.files.length, dependencyGateUnchanged: true, drift });
write('disposition.json', { decision: 'PARTIAL', executionStatus: 'IN_PROGRESS',
  finalRuntime: 'FAIL_TEST_ORACLE; correction typechecked but not rerun after 799/800-request tranche',
  completeLocalSubset: { runId: 'd137-local-20261001-r7', cases: 150, exitCode: 0 },
  latestObservedAssertions: { runId: 'd137-local-20261001-r9', passAssertions: 223, failedAssertions: 0, finalExitCode: 1, acceptedAsFullRun: false },
  coverage: last.acceptance, productionDefect: 'NONE_CONFIRMED_IN_EXECUTED_SCOPE; not an exhaustive security clearance',
  nextDay: 'NOT_STARTED', nextRequired: ['retarget final Redis tombstone oracle on a newly recorded bounded continuation run', 'complete remaining route-role-resource-state rows', 'fresh private-object/public-bypass/revocation/cache proofs', 'real integrated quota threshold/isolation proof', 'full acceptance validator and security sign-off'] });

const dirs = ['output-evidence/security/day137', 'scripts/qa/day137'];
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
const names = dirs.flatMap(d => walk(path.join(root, d))).concat(path.join(root, 'backend/scripts/day137-cross-role-proof.ts'));
const fingerprints = names.map(file => { const b = fs.readFileSync(file); return { path: path.relative(root, file).replaceAll('\\', '/'), bytes: b.length, sha256: sha256(b) }; }).sort((a, b) => a.path.localeCompare(b.path));
// All runner sessions have exited and ports are released before this script.
// Immediate second read verifies stable bytes; no asynchronous writers allowed.
if (fingerprints.some(f => { const b = fs.readFileSync(path.join(root, f.path)); return b.length !== f.bytes || sha256(b) !== f.sha256; })) throw new Error('WRITER_NOT_FROZEN');
write('evidence-manifest.json', { schemaVersion: 1, capturedAt: new Date().toISOString(), fileCount: fingerprints.length, sourceFingerprint: baseline.sourceFingerprint, files: fingerprints });
write('integrity-validation.json', { verdict: 'PASS', verifiedFiles: fingerprints.length, stableSecondRead: true, behaviorAcceptance: 'PARTIAL; integrity does not upgrade behavior' });
console.log(JSON.stringify({ decision: 'PARTIAL', integrity: 'PASS', cleanup: 'PASS', source: 'PASS', observedTargetRows: last.acceptance.observedTargetRows, missingRows: last.acceptance.missingTargetRows, out }));
