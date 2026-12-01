import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '../../..');
const runId = process.argv[2];
if (!/^d137-entry-[a-z0-9-]{6,40}$/.test(runId ?? '')) throw new Error('RUN_ID');
const out = path.join(root, 'output-evidence/security/day137', runId);
if (fs.existsSync(out)) throw new Error('IMMUTABLE_RUN');
const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const hash = b => crypto.createHash('sha256').update(b).digest('hex');
const proof = p => {
  const b = fs.readFileSync(path.join(root, p));
  return { path: p, bytes: b.length, sha256: hash(b) };
};
const gatePath = 'docs/management/gates/D136-SECURITY-EXIT-20261001.json';
const gate = read(gatePath);
const refs = Object.values(gate).filter(v => v?.path && v.sha256);
const checks = [];
const check = (id, pass) => checks.push({ id, pass });
check('dependency_PASS', gate.decision === 'PASS' && gate.execution_status === 'COMPLETE');
check('dependency_identity', proof(gatePath).sha256 === '370e19c1340141013392ec002609d7685db1f76042bf740a7b8c2d9c31e9dd30');
for (const ref of refs) check(`dependency:${ref.path}`, JSON.stringify(proof(ref.path)) === JSON.stringify(ref));
const old = read('output-evidence/security/day135/closure-20260928-r2/final-source-manifest.json');
const drift = old.files.filter(f => {
  try { const p = proof(f.path); return p.bytes !== f.bytes || p.sha256 !== f.sha256; }
  catch { return true; }
}).map(f => f.path);
check('D135_D136_source_consistency', drift.length === 0);
const frozen = read(gate.manifest.path);
check('D136_frozen_pack', frozen.files.every(f => {
  const b = fs.readFileSync(path.join(root, f.path));
  return b.length === f.bytes && hash(b) === f.sha256;
}));
const routes = [];
for (const name of fs.readdirSync(path.join(root, 'backend/src/routes')).filter(n => n.endsWith('.ts')).sort()) {
  const source = `backend/src/routes/${name}`;
  const text = fs.readFileSync(path.join(root, source), 'utf8');
  const re = /app\.(get|post|put|patch|delete)\b(?:<[\s\S]{0,1600}?>)?\s*\(\s*(['"`])([^'"`]+)\2/g;
  for (const m of text.matchAll(re)) routes.push({ method: m[1].toUpperCase(), path: m[3], source, line: text.slice(0, m.index).split(/\r?\n/).length });
}
check('routes_nonempty_unique', routes.length > 0 && new Set(routes.map(r => `${r.method} ${r.path}`)).size === routes.length);
const roles = ['anonymous', 'owner_adopter', 'outsider', 'shelter_A', 'shelter_B'];
const rows = routes.flatMap((r, i) => roles.map(role => ({
  caseId: `D137-R${String(i + 1).padStart(3, '0')}-${role}`,
  ...r, role, resourceStates: 'TO_BE_RECONCILED_WITH_SOURCE_CONTRACT',
  expected: null, sqlOracle: null, fixture: null, verdict: 'NOT_RUN',
})));
const files = old.files.map(f => proof(f.path));
const contract = {
  schemaVersion: 1, day: 137, runId, capturedAt: new Date().toISOString(),
  dependency: proof(gatePath), gitHead: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  sourceFingerprint: hash(Buffer.from(files.map(f => `${f.path}:${f.bytes}:${f.sha256}`).join('\n'))),
  allowlist: ['scripts/qa/day137', 'backend/scripts/day137-*', 'docs/qa/security/day137', 'docs/management', 'Knowledge log', 'output-evidence/security/day137'],
  protected: ['backend/src', 'backend/prisma', 'mobile', 'backend/package-lock.json', gatePath],
  realDependencies: ['run-owned PostgreSQL/PostGIS', 'run-owned Redis', 'fixture-only Storage proof'],
  mandatory: ['D137-V01', 'D137-V02', 'D137-V03', 'D137-V04'],
  forbidden: ['production fixes without deviation', 'cloud policies/schema/config mutation', 'Day113 implementation', 'old counts as current acceptance'],
  stop: ['source drift', 'new product defect', 'same harness failure after one correction', 'external scope not authorized'],
  localEnvelope: { maxApiRequests: 800, maxConcurrentRequests: 4, maxRuntimeMinutes: 20, maxOwnedUsers: 4, storageMaxObjects: 2 },
  cleanup: ['SQL fixture readback', 'Redis keys empty', 'object deletion readback', 'owned process identity/ports released'],
};
fs.mkdirSync(out, { recursive: true });
const write = (name, value) => fs.writeFileSync(path.join(out, name), `${JSON.stringify(value, null, 2)}\n`, 'utf8');
write('contract.json', contract);
write('source-manifest.json', { files, sourceFingerprint: contract.sourceFingerprint, fileCount: files.length });
write('route-role-matrix.json', { schemaVersion: 1, runId, roles, routeCount: routes.length, rowCount: rows.length, rows });
write('entry-validation.json', { verdict: checks.every(c => c.pass) ? 'PASS' : 'BLOCKED', checks, drift });
console.log(JSON.stringify({ verdict: checks.every(c => c.pass) ? 'PASS' : 'BLOCKED', routes: routes.length, roleRows: rows.length, sourceFiles: files.length, out }));
if (checks.some(c => !c.pass)) process.exitCode = 1;
