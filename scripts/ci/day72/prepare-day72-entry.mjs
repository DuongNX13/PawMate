import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..', '..', '..');
const outputDir = path.join(root, 'output-evidence', 'day72');
const gatePath = path.join(
  root,
  'docs',
  'management',
  'gates',
  'D72-ENTRY-20260731.json',
);
const baselinePath = path.join(outputDir, 'day72-source-baseline.json');
fs.mkdirSync(outputDir, { recursive: true });

const normalizePath = (value) => value.split(path.sep).join('/');
const sha256 = (buffer) =>
  crypto.createHash('sha256').update(buffer).digest('hex');
const readJson = (relativePath) =>
  JSON.parse(
    fs.readFileSync(path.join(root, relativePath), 'utf8').replace(/^\uFEFF/u, ''),
  );
const inspect = (relativePath) => {
  const absolutePath = path.join(root, relativePath);
  if (!fs.existsSync(absolutePath)) {
    return {
      path: normalizePath(relativePath),
      exists: false,
      bytes: 0,
      sha256: null,
    };
  }
  const buffer = fs.readFileSync(absolutePath);
  return {
    path: normalizePath(relativePath),
    exists: true,
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
};

const day71Exit = readJson('docs/management/gates/D71-EXIT-20260731.json');
const day71Defects = readJson(
  'output-evidence/day71/day71-defect-list.json',
);
if (
  day71Exit.dayDoD !== 'PASS' ||
  day71Exit.execution?.notExecuted !== 0 ||
  day71Exit.openDefects?.length !== 1 ||
  day71Exit.openDefects[0]?.id !== 'D71-P1-001'
) {
  throw new Error('Day 72 cannot open: Day 71 handoff is not exact.');
}
if (
  day71Defects.counts?.P0 !== 0 ||
  day71Defects.counts?.P1 !== 1 ||
  day71Defects.defects?.[0]?.defectId !== 'D71-P1-001' ||
  day71Defects.defects?.[0]?.status !== 'OPEN'
) {
  throw new Error('Day 72 cannot open: defect selector is not exact.');
}

const sourceAllowlist = [
  'backend/src/features/adoption/persistence/adoption-repository.ts',
  'backend/src/features/adoption/persistence/prisma-adoption-repository.ts',
  'backend/src/services/adoption/adoption-service.ts',
  'backend/src/routes/adoption.ts',
  'backend/tests/helpers/adoption-fixtures.ts',
  'backend/tests/helpers/adoption-backend-feature-harness.ts',
  'backend/tests/adoption.repository.test.ts',
  'backend/tests/adoption.service.test.ts',
  'backend/tests/adoption.routes.test.ts',
  'mobile/lib/app/router/app_route_registry.dart',
  'mobile/lib/app/router/app_router.dart',
  'mobile/lib/features/adoption/application/my_adoption_requests_provider.dart',
  'mobile/lib/features/adoption/data/adoption_request_chat_api.dart',
  'mobile/lib/features/adoption/domain/adoption_request_chat_models.dart',
  'mobile/lib/features/adoption/presentation/adoption_swipe_deck_screen.dart',
  'mobile/lib/features/adoption/presentation/my_adoption_requests_screen.dart',
  'mobile/test/app/router/app_route_registry_test.dart',
  'mobile/test/app/router/app_router_contract_test.dart',
  'mobile/test/app/router/auth_route_guard_test.dart',
  'mobile/test/features/adoption/adoption_request_chat_api_test.dart',
  'mobile/test/features/adoption/day72_my_adoption_requests_provider_test.dart',
  'mobile/test/features/adoption/day72_my_adoption_requests_screen_test.dart',
];
const sourceBaseline = {
  schemaVersion: 1,
  day: 72,
  status: 'FROZEN',
  capturedAt: new Date().toISOString(),
  defectId: 'D71-P1-001',
  sourceAllowlist,
  files: sourceAllowlist.map(inspect),
};
sourceBaseline.fingerprintSha256 = sha256(
  Buffer.from(
    sourceBaseline.files
      .map(
        (item) =>
          `${item.exists ? item.sha256 : 'MISSING'} ${item.bytes} ${item.path}`,
      )
      .join('\n'),
    'utf8',
  ),
);
fs.writeFileSync(
  baselinePath,
  `${JSON.stringify(sourceBaseline, null, 2)}\n`,
  'utf8',
);

const gate = {
  schemaVersion: 1,
  gateId: 'D72-ENTRY-20260731',
  day: 72,
  lane: 'FIX/INTEGRATION',
  status: 'PASS',
  openedAt: new Date().toISOString(),
  scope: {
    defectIds: ['D71-P1-001'],
    objective:
      'Expose server-authoritative My Adoption Requests and render ST-20 when the authenticated request list succeeds with zero rows.',
    apiContract: {
      method: 'GET',
      path: '/adoption/requests',
      authentication: 'required',
      cache: 'no-store',
      response: 'safe request summaries owned by the authenticated adopter',
      emptyBehavior:
        'data=[] renders ST-20 with CTA Khám phá bé cần nhận nuôi -> /adoption',
    },
    constraints: [
      'No fabricated local request list or unconditional empty state.',
      'No schema migration: existing adopterUserId index and listing/chat relations are reused.',
      'No new feature beyond D71-P1-001 closure.',
      'Preserve the Day 71 FAIL history.',
    ],
  },
  dependencies: {
    day71Exit: inspect('docs/management/gates/D71-EXIT-20260731.json'),
    day71Defects: inspect('output-evidence/day71/day71-defect-list.json'),
  },
  sourceBaseline: {
    path: normalizePath(path.relative(root, baselinePath)),
    fingerprintSha256: sourceBaseline.fingerprintSha256,
    fileCount: sourceBaseline.files.length,
  },
  allowlist: [
    ...sourceAllowlist,
    'scripts/ci/day72/**',
    'output-evidence/day72/**',
    'docs/qa/android/day72/**',
    'docs/engineering/day72_android_edge_fix_status.md',
    'docs/management/gates/D72-*.json',
    'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md',
    'D:/My Playground/Knowledge log/knowledge_*.md',
  ],
  denylist: [
    'backend/prisma/schema.prisma',
    'backend/prisma/sql/**',
    'backend/package.json',
    'backend/package-lock.json',
    'mobile/pubspec.yaml',
    'mobile/pubspec.lock',
    'feature flags and environment configuration',
    'historical Day 71 evidence, reports and gates',
    'all source files not listed in sourceAllowlist',
  ],
  rollback: {
    rule:
      'Restore only Day 72 allowlisted files from day72-source-baseline.json or delete Day 72-created files; never reset the dirty worktree.',
    baseline: normalizePath(path.relative(root, baselinePath)),
  },
  definitionOfDone: [
    'D71-P1-001 regression tests PASS in backend and mobile.',
    'Empty server result renders exact ST-20 and the CTA routes to /adoption.',
    'Non-empty server result renders request summaries without exposing private form fields.',
    'Focused and full regression gates PASS.',
    'Exact rebuilt APK is installed and ST-20 plus affected Adoption smoke PASS.',
    'P0=0 and P1=0; source allowlist and evidence manifest validate PASS.',
  ],
  branch: execFileSync('git', ['branch', '--show-current'], {
    cwd: root,
    encoding: 'utf8',
  }).trim(),
  head: execFileSync('git', ['rev-parse', 'HEAD'], {
    cwd: root,
    encoding: 'utf8',
  }).trim(),
  dirtyEntries: execFileSync('git', ['status', '--short'], {
    cwd: root,
    encoding: 'utf8',
  })
    .split(/\r?\n/u)
    .filter(Boolean).length,
};
fs.writeFileSync(gatePath, `${JSON.stringify(gate, null, 2)}\n`, 'utf8');
process.stdout.write(
  `${JSON.stringify({
    gate: gate.status,
    defectIds: gate.scope.defectIds,
    baseline: gate.sourceBaseline,
    allowlistFiles: sourceAllowlist.length,
  }, null, 2)}\n`,
);
