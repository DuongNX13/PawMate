import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const repository = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const runId = 'entry-20260928-r1';
const output = join(repository, 'output-evidence/security/day134', runId);
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const fail = (code) => { throw new Error(code); };
const assert = (condition, code) => { if (!condition) fail(code); };
const ref = (path) => {
  const absolute = join(repository, path);
  assert(existsSync(absolute), `MISSING:${path}`);
  const content = readFileSync(absolute);
  return { path: relative(repository, absolute).replaceAll('\\', '/'), bytes: content.length, sha256: sha256(content) };
};
const portFree = (port) => new Promise((resolvePort) => {
  const socket = net.createConnection({ host: '127.0.0.1', port });
  const finish = (free) => { socket.destroy(); resolvePort(free); };
  socket.setTimeout(350, () => finish(true));
  socket.once('connect', () => finish(false));
  socket.once('error', () => finish(true));
});

const historical = [
  { path: 'docs/management/gates/D131-SECURITY-EXIT-20260922.json', bytes: 8329, sha256: '6da03fdba5dd9774e0dbeda509f545c86ab0c895ebec98877caf4d30ee6281f7' },
  { path: 'docs/management/gates/D132-SECURITY-EXIT-20260925.json', bytes: 5052, sha256: '3c4e9c0c3b9201ed1b387cf24e1c5dc2da20b867577747ad3584d3f312611a5e' },
  { path: 'docs/management/gates/D133-SECURITY-EXIT-20260928.json', bytes: 3997, sha256: 'd1812c6814a3b0e3f7c74d6be24d6c3ffe1ba4698d106080a5115a3f523fb1e5' },
];
for (const expected of historical) {
  const actual = ref(expected.path);
  assert(actual.bytes === expected.bytes && actual.sha256 === expected.sha256, `GATE_DRIFT:${expected.path}`);
}

const authorizationPath = 'docs/qa/security/day134/DAY134_PRELAUNCH_AUTHORIZATION_20260928.json';
const envelopePath = 'docs/qa/security/day134/DAY134_TEST_ENVELOPE_20260928.md';
const authorization = JSON.parse(readFileSync(join(repository, authorizationPath), 'utf8'));
assert(authorization.target?.projectRef === 'qeoowayxfqyhfcgnrfnv', 'TARGET_REF');
assert(authorization.target?.classification === 'prelaunch_main_no_real_user_data', 'TARGET_CLASSIFICATION');
assert(authorization.scope?.day === 'D134' && authorization.scope?.syntheticOnly === true && authorization.scope?.deleteOnlyRunOwned === true, 'SCOPE_IDENTITY');
assert(authorization.scope?.policyMutation === false && authorization.scope?.bucketMutation === false && authorization.scope?.existingObjectMutation === false && authorization.scope?.existingAuthUserMutation === false, 'MUTATION_SCOPE');
assert(authorization.scope?.maximumAuthUsers === 2 && authorization.scope?.maximumObjects === 10 && authorization.scope?.maximumUploadBytes === 10485760 && authorization.scope?.paidProviderCalls === 0, 'BUDGET_SCOPE');

const envPath = join(repository, 'backend/.env.local');
const env = dotenv.parse(readFileSync(envPath));
const first = (...values) => values.find((value) => typeof value === 'string' && value.trim().length > 0)?.trim();
const supabaseAnonKey = first(env.SUPABASE_PUBLISHABLE_KEY, env.SUPABASE_ANON_KEY);
const supabaseServiceRoleKey = first(env.SUPABASE_SECRET_KEY, env.SUPABASE_SERVICE_ROLE_KEY);
assert(first(env.SUPABASE_PROJECT_REF) && first(env.SUPABASE_URL) && supabaseAnonKey && supabaseServiceRoleKey, 'SUPABASE_CONFIG_INCOMPLETE');
assert(env.SUPABASE_PROJECT_REF === authorization.target.projectRef, 'CONFIG_PROJECT_REF');
assert(new URL(env.SUPABASE_URL).hostname === `${authorization.target.projectRef}.supabase.co`, 'CONFIG_URL_REF');

for (const runtime of [
  'output-evidence/day66/portable-postgres/pgsql/bin/pg_ctl.exe',
  'output-evidence/day66/portable-postgres/pgsql/bin/initdb.exe',
  'output-evidence/day67/portable-redis/redis-3.0.504/redis-server.exe',
  'output-evidence/day67/portable-redis/redis-3.0.504/redis-cli.exe',
  'backend/node_modules/tsx/dist/cli.mjs',
  'mobile/build/app/outputs/flutter-apk/app-debug.apk',
]) assert(existsSync(join(repository, runtime)), `RUNTIME_MISSING:${runtime}`);

const plannedPorts = [31341, 31342, 55434, 56384];
const portStates = [];
for (const port of plannedPorts) portStates.push({ port, free: await portFree(port) });
assert(portStates.every((item) => item.free), 'PLANNED_PORT_OCCUPIED');

const sourcePaths = [
  'backend/package.json', 'backend/package-lock.json', 'backend/prisma/schema.prisma',
  'backend/src/config/env.ts', 'backend/src/app.ts',
  'backend/src/repositories/redis-auth-session-store.ts',
  'backend/src/services/auth/auth-service.ts',
  'backend/src/security/bounded-provider-operation.ts',
  'backend/src/security/distributed-action-quota.ts',
  'backend/src/security/quota-email-verification-gateway.ts',
  'backend/src/security/redis-action-quota-store.ts',
  'backend/src/infrastructure/rescue-media-storage.ts',
  'backend/src/routes/auth.ts', 'backend/src/routes/adoption.ts',
  'backend/src/routes/adoption-chat.ts', 'backend/src/routes/rescue.ts',
  'backend/src/routes/vets.ts',
  'backend/scripts/seed-mobile-e2e-user.cjs',
  'backend/scripts/day132-prelaunch-live.ts',
  'mobile/pubspec.yaml', 'mobile/pubspec.lock',
  'mobile/lib/core/network/app_dio.dart',
  'mobile/lib/features/auth/data/auth_api.dart',
  'mobile/lib/features/auth/application/auth_session_coordinator.dart',
  'mobile/test/features/auth/auth_logout_api_integration_test.dart',
  'mobile/build/app/outputs/flutter-apk/app-debug.apk',
  authorizationPath, envelopePath,
];
const files = sourcePaths.map(ref);
assert(new Set(files.map((item) => item.path)).size === files.length, 'SOURCE_DUPLICATE');

mkdirSync(output, { recursive: true });
const capturedAt = new Date().toISOString();
const manifest = {
  schemaVersion: 1,
  runId,
  capturedAt,
  gitHead: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repository, encoding: 'utf8' }).trim(),
  dirtyFingerprintSha256: sha256(execFileSync('git', ['status', '--porcelain=v1', '-z'], { cwd: repository })),
  files,
};
writeFileSync(join(output, 'source-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
const validation = {
  schemaVersion: 1,
  runId,
  capturedAt,
  verdict: 'PASS',
  gatesVerified: historical.length,
  sourceFilesFrozen: files.length,
  targetProjectRef: authorization.target.projectRef,
  targetClassification: authorization.target.classification,
  secretsPersisted: false,
  portStates,
  limits: authorization.scope,
  next: 'D134_ENTRY_GATE_MAY_BE_CREATED',
};
writeFileSync(join(output, 'entry-validation.json'), `${JSON.stringify(validation, null, 2)}\n`);
process.stdout.write(`${JSON.stringify({ verdict: 'PASS', runId, gatesVerified: historical.length, sourceFilesFrozen: files.length, portsFree: portStates.length })}\n`);
