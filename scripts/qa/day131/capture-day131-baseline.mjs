import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '../../..');
const runId = process.argv[2];

if (!runId || !/^run-[0-9]{8}-[0-9]{6}-r[0-9]+$/.test(runId)) {
  throw new Error('Usage: node capture-day131-baseline.mjs run-YYYYMMDD-HHMMSS-rN');
}

const outputRoot = path.join(root, 'output-evidence/security/day-131', runId);
fs.mkdirSync(outputRoot, { recursive: true });

const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const proof = relativePath => {
  const absolutePath = path.join(root, relativePath);
  const bytes = fs.readFileSync(absolutePath);
  return {
    path: relativePath.replaceAll('\\', '/'),
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
};

const allowlist = [
  'backend/src/config/env.ts',
  'backend/src/app.ts',
  'backend/src/index.ts',
  'backend/src/routes/health.ts',
  'backend/src/services/auth/auth-service.ts',
  'backend/src/integrations/supabase-auth-gateway.ts',
  'backend/src/integrations/oauth-verifier.ts',
  'backend/tests/env.test.ts',
  'backend/tests/auth.service.test.ts',
  'backend/tests/oauth-verifier.test.ts',
  'backend/.env.example',
  'backend/README.md',
  'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md',
];

const protectedPaths = [
  'docs/management/gates/D130-SECURITY-EXIT-20260921.json',
  'docs/management/gates/D112-EXIT-20260921.json',
  'backend/prisma/schema.prisma',
  'backend/package.json',
  'backend/package-lock.json',
];

const git = (...args) => execFileSync('git', args, {
  cwd: root,
  encoding: 'utf8',
  windowsHide: true,
}).trim();

const payload = {
  schemaVersion: '1.0',
  day: 131,
  runId,
  capturedAt: new Date().toISOString(),
  git: {
    head: git('rev-parse', 'HEAD'),
    branch: git('branch', '--show-current'),
    dirtyPorcelainSha256: sha256(Buffer.from(git('status', '--porcelain=v1', '-z'), 'utf8')),
  },
  dependency: proof('docs/management/gates/D130-SECURITY-EXIT-20260921.json'),
  allowlist: allowlist.map(proof),
  protected: protectedPaths.map(proof),
  externalMutationsAuthorized: false,
  productionSecretRotationAuthorized: false,
};

const outputPath = path.join(outputRoot, 'baseline.json');
fs.writeFileSync(outputPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ outputPath, runId, allowlist: payload.allowlist.length, protected: payload.protected.length }, null, 2));

