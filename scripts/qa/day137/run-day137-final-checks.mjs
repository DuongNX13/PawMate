import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { loadAndValidate, sha256 } from './validate-day137-pack.mjs';

const root = path.resolve(import.meta.dirname, '../../..');
const out = path.join(root, 'output-evidence/security/day137/d137-final-checks-20261001-r1');
if (fs.existsSync(out)) throw new Error('IMMUTABLE_RUN');
fs.mkdirSync(out, { recursive: true });
const records = [];
const write = (name, value) => fs.writeFileSync(path.join(out, name), JSON.stringify(value, null, 2) + '\n');
const run = (id, args, cwd = root) => {
  const stdout = fs.openSync(path.join(out, `${id}.stdout.log`), 'wx');
  const stderr = fs.openSync(path.join(out, `${id}.stderr.log`), 'wx');
  const startedAt = new Date().toISOString();
  const r = spawnSync(process.execPath, args, { cwd, stdio: ['ignore', stdout, stderr], timeout: 180000 });
  fs.closeSync(stdout); fs.closeSync(stderr);
  const record = { id, command: [process.execPath, ...args], startedAt, endedAt: new Date().toISOString(), exitCode: r.status, error: r.error?.message };
  records.push(record); write('commands.json', records);
  return r.status;
};
const mandatory = [
  run('validator-tests', ['--test', 'scripts/qa/day137/validate-day137-pack.test.mjs']),
  run('harness-types', ['node_modules/typescript/bin/tsc', '--noEmit', '--target', 'ES2022', '--module', 'commonjs', '--esModuleInterop', '--skipLibCheck', 'scripts/day137-cross-role-proof.ts'], path.join(root, 'backend')),
];
const npmCli = 'C:/Users/duongnx/AppData/Local/Microsoft/WinGet/Packages/OpenJS.NodeJS.LTS_Microsoft.Winget.Source_8wekyb3d8bbwe/node-v24.14.0-win-x64/node_modules/npm/bin/npm-cli.js';
if (!fs.existsSync(npmCli)) throw new Error('NPM_NOT_RESOLVED');
const auditExit = run('production-dependency-audit', [npmCli, 'audit', '--omit=dev', '--json'], path.join(root, 'backend'));
let audit;
try { audit = JSON.parse(fs.readFileSync(path.join(out, 'production-dependency-audit.stdout.log'), 'utf8')); } catch { /* Missing authoritative result fails closed. */ }
const auditPass = !audit?.error && audit?.metadata?.vulnerabilities?.high === 0 && audit?.metadata?.vulnerabilities?.critical === 0 && auditExit === 0;
for (const id of ['d137-local-20261001-r7', 'd137-local-20261001-r8', 'd137-local-20261001-r9']) {
  const result = loadAndValidate(root, id);
  write(`${id}-validation.json`, result);
  console.log(JSON.stringify({ runId: id, execution: result.execution.verdict, cleanup: result.cleanup.verdict, acceptance: result.acceptance }));
}
// Total means all attempts, not only the latest green prefix. No more API tests
// are launched by this finalizer or after the declared 800-request tranche.
const attempts = fs.readdirSync(path.join(root, 'output-evidence/security/day137')).filter(n => /^d137-local-/.test(n)).map(runId => {
  const file = path.join(root, 'output-evidence/security/day137', runId, 'cross-role-results.json');
  const r = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : undefined;
  return { runId, requests: r?.requestCount ?? 0, recordedCases: r?.cases?.length ?? 0, passAssertions: r?.cases?.filter(c => c.verdict === 'PASS').length ?? 0 };
});
const totalRequests = attempts.reduce((n, r) => n + r.requests, 0);
write('execution-budget.json', { maxRequests: 800, totalRequests, requestsRemaining: 800 - totalRequests, disposition: 'STOP_NEW_RUNTIME_CASES; final correction requires a separately recorded continuation tranche', attempts });
const scans = [];
const recurse = folder => fs.readdirSync(folder, { withFileTypes: true }).flatMap(e => e.isDirectory() ? recurse(path.join(folder, e.name)) : [path.join(folder, e.name)]);
const patterns = { jwt: /\beyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\b/, secret_key: /\bsb_secret_[A-Za-z0-9_-]{20,}\b/, real_email: /[A-Za-z0-9._%+-]+@(?!pawmate\.test\b|example\.(?:com|invalid)\b|test\.com\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}/ };
for (const file of recurse(path.join(root, 'output-evidence/security/day137')).filter(f => /\.(json|log|txt|md|xml)$/.test(f))) {
  const text = fs.readFileSync(file, 'utf8');
  for (const [kind, pattern] of Object.entries(patterns)) if (pattern.test(text)) scans.push({ path: path.relative(root, file).replaceAll('\\', '/'), kind });
}
write('secret-pii-scan.json', { verdict: scans.length ? 'REVIEW_REQUIRED' : 'PASS', scope: 'Day137 retained JSON/log/text; lexical scan, not proof of absence of every possible PII format', matches: scans });
const sources = ['backend/scripts/day137-cross-role-proof.ts', 'scripts/qa/day137/Invoke-Day137LocalMatrix.ps1', 'scripts/qa/day137/validate-day137-pack.mjs', 'scripts/qa/day137/validate-day137-pack.test.mjs', 'scripts/qa/day137/run-day137-final-checks.mjs'];
write('final-harness-identity.json', { capturedAt: new Date().toISOString(), finalRuntimeRetest: 'NOT_RUN_BUDGET_STOP', files: sources.map(p => { const b = fs.readFileSync(path.join(root, p)); return { path: p, bytes: b.length, sha256: sha256(b) }; }) });
write('final-checks.json', { verdict: mandatory.every(e => e === 0) && auditPass && !scans.length && totalRequests <= 800 ? 'PASS_LOCAL_CHECKS_ONLY' : 'FAIL_OR_REVIEW_REQUIRED', mandatoryExitCodes: mandatory, auditExitCode: auditExit, auditVulnerabilities: audit?.metadata?.vulnerabilities, totalRequests, acceptance: 'PARTIAL_NOT_SIGNED_OFF' });
if (mandatory.some(e => e !== 0) || !auditPass || scans.length || totalRequests > 800) process.exitCode = 1;
